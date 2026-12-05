// Loads the villa photos in prisma/starter-photos/ into the website gallery.
//
// Runs on every deploy (from prisma/seed.ts). For each photo in manifest.json:
//   - skipped if it was already imported before (remembered in the AppState table),
//     so photos the owner deletes in the dashboard never come back;
//   - otherwise uploaded to Cloudinary and added to the gallery.
// If Cloudinary isn't set up yet it does nothing; it will run on the next deploy.
// It never throws: a photo problem must not stop the website from deploying.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import type { PrismaClient } from "../src/generated/prisma/client";
import { CLOUDINARY_FOLDER, signParams } from "../src/lib/cloudinary-sign";
import { DEFAULT_CATEGORIES } from "../src/lib/defaults";

export const STARTER_DIR = path.join(import.meta.dirname, "starter-photos");

const manifestSchema = z.object({
  photos: z.array(
    z.object({
      file: z.string().regex(/^[a-z0-9-]+\.(webp|jpe?g|png)$/, "Use lowercase letters, numbers and dashes in file names"),
      category: z.string().regex(/^[a-z0-9-]+$/),
      title: z.string().max(200).default(""),
      alt: z.string().min(5).max(300),
      isHero: z.boolean().optional(),
    }),
  ),
});
export type StarterManifest = z.infer<typeof manifestSchema>;

export async function loadManifest(dir = STARTER_DIR): Promise<StarterManifest> {
  const raw = JSON.parse(await readFile(path.join(dir, "manifest.json"), "utf8"));
  return manifestSchema.parse(raw);
}

export function starterPublicId(file: string): string {
  return `${CLOUDINARY_FOLDER}/starter/${file.replace(/\.[a-z]+$/, "")}`;
}

const flagKey = (publicId: string) => `starterPhoto:${publicId}`;

type Db = Pick<PrismaClient, "appState" | "category" | "mediaItem">;

export type ImportResult = {
  status: "skipped-no-cloudinary" | "nothing-to-do" | "done" | "partial";
  uploaded: string[];
  failed: { file: string; error: string }[];
};

export async function importStarterPhotos(opts: {
  db: Db;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  dir?: string;
  log?: (msg: string) => void;
}): Promise<ImportResult> {
  const { db, env = process.env, fetchImpl = fetch, dir = STARTER_DIR, log = (m) => console.log(`[starter photos] ${m}`) } = opts;
  const result: ImportResult = { status: "nothing-to-do", uploaded: [], failed: [] };

  const manifest = await loadManifest(dir);
  const flags = await db.appState.findMany({ where: { key: { startsWith: "starterPhoto:" } } });
  const done = new Set(flags.map((f) => f.key));
  const todo = manifest.photos.filter((p) => !done.has(flagKey(starterPublicId(p.file))));
  if (todo.length === 0) return result;

  const cloudName = env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    log(`${todo.length} photo(s) waiting. Skipped for now: they load automatically once Cloudinary is set up.`);
    return { ...result, status: "skipped-no-cloudinary" };
  }

  // Make sure every category used in the manifest exists.
  const categories = new Map((await db.category.findMany()).map((c) => [c.slug, c.id]));
  for (const slug of new Set(todo.map((p) => p.category))) {
    if (categories.has(slug)) continue;
    const name = DEFAULT_CATEGORIES.find((c) => c.slug === slug)?.name ?? slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    const max = await db.category.aggregate({ _max: { sortOrder: true } });
    const created = await db.category.create({ data: { name, slug, sortOrder: (max._max.sortOrder ?? 0) + 1 } });
    categories.set(slug, created.id);
  }

  let heroTaken = (await db.mediaItem.count({ where: { isHero: true } })) > 0;
  let sortOrder = (await db.mediaItem.aggregate({ where: { kind: "IMAGE" }, _max: { sortOrder: true } }))._max.sortOrder ?? 0;

  for (const photo of todo) {
    const publicId = starterPublicId(photo.file);
    try {
      const existing = await db.mediaItem.findUnique({ where: { publicId } });
      if (!existing) {
        const uploaded = await uploadToCloudinary({ dir, file: photo.file, publicId, cloudName, apiKey, apiSecret, fetchImpl });
        const isHero = !!photo.isHero && !heroTaken;
        await db.mediaItem.create({
          data: {
            kind: "IMAGE",
            publicId: uploaded.public_id,
            url: uploaded.secure_url,
            width: uploaded.width ?? null,
            height: uploaded.height ?? null,
            title: photo.title,
            alt: photo.alt,
            categoryId: categories.get(photo.category) ?? null,
            sortOrder: ++sortOrder,
            isHero,
          },
        });
        if (isHero) heroTaken = true;
        result.uploaded.push(photo.file);
      }
      await db.appState.upsert({
        where: { key: flagKey(publicId) },
        create: { key: flagKey(publicId), value: new Date().toISOString() },
        update: {},
      });
    } catch (e) {
      result.failed.push({ file: photo.file, error: (e as Error).message });
      log(`Could not import ${photo.file}: ${(e as Error).message} (will retry on the next deploy)`);
    }
  }

  result.status = result.failed.length ? "partial" : "done";
  log(`Imported ${result.uploaded.length} photo(s)${result.failed.length ? `, ${result.failed.length} failed` : ""}.`);
  return result;
}

async function uploadToCloudinary(o: {
  dir: string;
  file: string;
  publicId: string;
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  fetchImpl: typeof fetch;
}): Promise<{ public_id: string; secure_url: string; width?: number; height?: number }> {
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { overwrite: "true", public_id: o.publicId, timestamp };
  const form = new FormData();
  form.append("file", new Blob([await readFile(path.join(o.dir, o.file))]), o.file);
  form.append("api_key", o.apiKey);
  form.append("timestamp", String(timestamp));
  form.append("public_id", o.publicId);
  form.append("overwrite", "true");
  form.append("signature", signParams(params, o.apiSecret));

  const res = await o.fetchImpl(`https://api.cloudinary.com/v1_1/${o.cloudName}/image/upload`, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(60_000),
  });
  const json = (await res.json().catch(() => ({}))) as { public_id?: string; secure_url?: string; width?: number; height?: number; error?: { message?: string } };
  if (!res.ok || !json.public_id || !json.secure_url) {
    throw new Error(json.error?.message ?? `Cloudinary upload failed (${res.status})`);
  }
  return json as { public_id: string; secure_url: string; width?: number; height?: number };
}
