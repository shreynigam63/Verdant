"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import { destroyAsset, isOwnCloudinaryUrl, signUpload } from "@/lib/cloudinary-server";
import { canonicalEmbedUrl, parseEmbedUrl } from "@/lib/embeds";
import { slugify } from "@/lib/slug";

type Result = { ok: true } | { ok: false; error: string };

function refresh() {
  revalidatePath("/admin/media");
  revalidatePath("/", "layout");
}

export async function getUploadSignature() {
  await requireAdmin();
  try {
    return { ok: true as const, ...signUpload() };
  } catch (e) {
    return { ok: false as const, error: (e as Error).message };
  }
}

const uploadedSchema = z.object({
  publicId: z.string().min(1).max(300),
  secureUrl: z.string().url(),
  resourceType: z.enum(["image", "video"]),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  duration: z.number().nonnegative().nullable(),
  categoryId: z.number().int().positive().nullable(),
  title: z.string().max(200).default(""),
});

export async function saveUploadedMedia(input: z.input<typeof uploadedSchema>): Promise<Result> {
  await requireAdmin();
  const d = uploadedSchema.parse(input);
  if (!isOwnCloudinaryUrl(d.secureUrl)) return { ok: false, error: "That file is not from your Cloudinary account." };
  const kind = d.resourceType === "video" ? "VIDEO" : "IMAGE";
  const last = await db.mediaItem.aggregate({ where: { kind: kind === "VIDEO" ? { in: ["VIDEO", "EMBED"] } : "IMAGE" }, _max: { sortOrder: true } });
  await db.mediaItem.create({
    data: {
      kind,
      publicId: d.publicId,
      url: d.secureUrl,
      width: d.width,
      height: d.height,
      durationSec: d.duration,
      categoryId: d.categoryId,
      title: d.title,
      sortOrder: (last._max.sortOrder ?? 0) + 1,
    },
  });
  refresh();
  return { ok: true };
}

export async function addEmbed(_prev: Result | null, formData: FormData): Promise<Result> {
  await requireAdmin();
  const url = String(formData.get("url") ?? "");
  const title = String(formData.get("title") ?? "").trim().slice(0, 200);
  const parsed = parseEmbedUrl(url);
  if (!parsed) return { ok: false, error: "Please paste a YouTube link or an Instagram Reel/post link." };
  const last = await db.mediaItem.aggregate({ where: { kind: { in: ["VIDEO", "EMBED"] } }, _max: { sortOrder: true } });
  await db.mediaItem.create({
    data: {
      kind: "EMBED",
      url: canonicalEmbedUrl(parsed),
      embedProvider: parsed.provider,
      embedId: parsed.id,
      title,
      sortOrder: (last._max.sortOrder ?? 0) + 1,
    },
  });
  refresh();
  return { ok: true };
}

const updateSchema = z.object({
  title: z.string().max(200).optional(),
  alt: z.string().max(300).optional(),
  categoryId: z.number().int().positive().nullable().optional(),
});

export async function updateMedia(id: number, input: z.input<typeof updateSchema>): Promise<Result> {
  await requireAdmin();
  await db.mediaItem.update({ where: { id }, data: updateSchema.parse(input) });
  refresh();
  return { ok: true };
}

/** Makes this item the Home page hero (or removes it if it already is). */
export async function toggleHero(id: number): Promise<Result> {
  await requireAdmin();
  const item = await db.mediaItem.findUnique({ where: { id } });
  if (!item || item.kind === "EMBED") return { ok: false, error: "Only uploaded photos or videos can be the hero." };
  await db.$transaction([
    db.mediaItem.updateMany({ where: { isHero: true }, data: { isHero: false } }),
    ...(item.isHero ? [] : [db.mediaItem.update({ where: { id }, data: { isHero: true } })]),
  ]);
  refresh();
  return { ok: true };
}

export async function reorderMedia(ids: number[]): Promise<Result> {
  await requireAdmin();
  const clean = z.array(z.number().int().positive()).max(2000).parse(ids);
  await db.$transaction(clean.map((id, i) => db.mediaItem.update({ where: { id }, data: { sortOrder: i + 1 } })));
  refresh();
  return { ok: true };
}

export async function deleteMedia(id: number): Promise<Result> {
  await requireAdmin();
  const item = await db.mediaItem.findUnique({ where: { id } });
  if (!item) return { ok: true };
  if (item.publicId) {
    try {
      await destroyAsset(item.publicId, item.kind === "VIDEO" ? "video" : "image");
    } catch (e) {
      return { ok: false, error: `Could not delete from Cloudinary: ${(e as Error).message}` };
    }
  }
  await db.mediaItem.delete({ where: { id } });
  refresh();
  return { ok: true };
}

// ----- Categories -----

export async function addCategory(_prev: Result | null, formData: FormData): Promise<Result> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  if (name.length < 2) return { ok: false, error: "Please enter a category name." };
  let slug = slugify(name);
  if (await db.category.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
  const last = await db.category.aggregate({ _max: { sortOrder: true } });
  await db.category.create({ data: { name, slug, sortOrder: (last._max.sortOrder ?? 0) + 1 } });
  refresh();
  return { ok: true };
}

export async function renameCategory(id: number, name: string): Promise<Result> {
  await requireAdmin();
  const clean = name.trim().slice(0, 60);
  if (clean.length < 2) return { ok: false, error: "Name is too short." };
  await db.category.update({ where: { id }, data: { name: clean } });
  refresh();
  return { ok: true };
}

export async function moveCategory(id: number, direction: -1 | 1): Promise<Result> {
  await requireAdmin();
  const all = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
  const i = all.findIndex((c) => c.id === id);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= all.length) return { ok: true };
  [all[i], all[j]] = [all[j], all[i]];
  await db.$transaction(all.map((c, idx) => db.category.update({ where: { id: c.id }, data: { sortOrder: idx } })));
  refresh();
  return { ok: true };
}

export async function deleteCategory(id: number): Promise<Result> {
  await requireAdmin();
  // Photos in this category are kept; they just become "uncategorised".
  await db.category.delete({ where: { id } });
  refresh();
  return { ok: true };
}
