import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { STARTER_DIR, importStarterPhotos, loadManifest, starterPublicId } from "../prisma/import-starter-photos";
import { signParams } from "@/lib/cloudinary-sign";
import { DEFAULT_CATEGORIES } from "@/lib/defaults";

describe("starter photo manifest", () => {
  it("is valid: files exist, categories are known, exactly one hero", async () => {
    const m = await loadManifest();
    expect(m.photos.length).toBeGreaterThan(0);
    for (const p of m.photos) {
      expect(existsSync(path.join(STARTER_DIR, p.file)), p.file).toBe(true);
      expect(DEFAULT_CATEGORIES.map((c) => c.slug), p.file).toContain(p.category);
    }
    expect(m.photos.filter((p) => p.isHero)).toHaveLength(1);
    expect(new Set(m.photos.map((p) => p.file)).size).toBe(m.photos.length);
  });
});

// A tiny in-memory stand-in for the database.
function fakeDb(opts: { flags?: string[]; media?: { publicId: string; isHero?: boolean }[]; categories?: string[] } = {}) {
  const state = {
    flags: new Map((opts.flags ?? []).map((k) => [k, "x"])),
    media: (opts.media ?? []).map((m, i) => ({ id: i + 1, kind: "IMAGE", sortOrder: i + 1, isHero: false, ...m })) as Record<string, unknown>[],
    categories: (opts.categories ?? DEFAULT_CATEGORIES.map((c) => c.slug)).map((slug, i) => ({ id: i + 1, slug, sortOrder: i })),
  };
  const db = {
    appState: {
      findMany: async () => [...state.flags.keys()].map((key) => ({ key, value: "x" })),
      upsert: async ({ where }: { where: { key: string } }) => state.flags.set(where.key, "x"),
    },
    category: {
      findMany: async () => state.categories,
      aggregate: async () => ({ _max: { sortOrder: state.categories.length } }),
      create: async ({ data }: { data: { slug: string } }) => {
        const c = { id: state.categories.length + 1, slug: data.slug, sortOrder: 99 };
        state.categories.push(c);
        return c;
      },
    },
    mediaItem: {
      count: async () => state.media.filter((m) => m.isHero).length,
      aggregate: async () => ({ _max: { sortOrder: state.media.length } }),
      findUnique: async ({ where }: { where: { publicId: string } }) => state.media.find((m) => m.publicId === where.publicId) ?? null,
      create: async ({ data }: { data: Record<string, unknown> }) => state.media.push({ id: state.media.length + 1, ...data }),
    },
  };
  return { db: db as never, state };
}

const keys = { CLOUDINARY_CLOUD_NAME: "demo", CLOUDINARY_API_KEY: "111", CLOUDINARY_API_SECRET: "shh" };

function fakeCloudinary(failFile?: string) {
  const calls: FormData[] = [];
  const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    const form = init!.body as FormData;
    calls.push(form);
    const publicId = String(form.get("public_id"));
    if (failFile && publicId.endsWith(failFile)) return new Response(JSON.stringify({ error: { message: "boom" } }), { status: 500 });
    return Response.json({ public_id: publicId, secure_url: `https://res.cloudinary.com/demo/image/upload/v1/${publicId}.webp`, width: 2000, height: 1125 });
  });
  return { fetchImpl: fetchImpl as unknown as typeof fetch, calls };
}

const quiet = () => {};

describe("importStarterPhotos", () => {
  it("waits quietly when Cloudinary isn't set up yet", async () => {
    const { db, state } = fakeDb();
    const { fetchImpl } = fakeCloudinary();
    const r = await importStarterPhotos({ db, env: {}, fetchImpl, log: quiet });
    expect(r.status).toBe("skipped-no-cloudinary");
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(state.media).toHaveLength(0);
  });

  it("uploads every photo with a valid signature and fills the gallery", async () => {
    const manifest = await loadManifest();
    const { db, state } = fakeDb();
    const { fetchImpl, calls } = fakeCloudinary();
    const r = await importStarterPhotos({ db, env: keys, fetchImpl, log: quiet });

    expect(r.status).toBe("done");
    expect(r.uploaded).toHaveLength(manifest.photos.length);
    expect(state.media).toHaveLength(manifest.photos.length);
    expect(state.media.filter((m) => m.isHero)).toHaveLength(1);
    expect(state.media[0]).toMatchObject({ alt: manifest.photos[0].alt, width: 2000, sortOrder: 1 });

    const f = calls[0];
    const expected = signParams({ overwrite: "true", public_id: String(f.get("public_id")), timestamp: Number(f.get("timestamp")) }, "shh");
    expect(f.get("signature")).toBe(expected);
    expect(f.get("api_key")).toBe("111");
    expect(f.get("public_id")).toBe(starterPublicId(manifest.photos[0].file));
  });

  it("does nothing on the next deploy, even if the owner deleted photos", async () => {
    const { db, state } = fakeDb();
    await importStarterPhotos({ db, env: keys, fetchImpl: fakeCloudinary().fetchImpl, log: quiet });
    state.media.length = 0; // owner deleted everything in the dashboard
    const again = fakeCloudinary();
    const r = await importStarterPhotos({ db, env: keys, fetchImpl: again.fetchImpl, log: quiet });
    expect(r.status).toBe("nothing-to-do");
    expect(again.fetchImpl).not.toHaveBeenCalled();
    expect(state.media).toHaveLength(0);
  });

  it("retries only the photos that failed", async () => {
    const manifest = await loadManifest();
    const failing = manifest.photos[1].file.replace(/\.[a-z]+$/, "");
    const { db, state } = fakeDb();
    const first = await importStarterPhotos({ db, env: keys, fetchImpl: fakeCloudinary(failing).fetchImpl, log: quiet });
    expect(first.status).toBe("partial");
    expect(first.failed).toHaveLength(1);

    const retry = fakeCloudinary();
    const second = await importStarterPhotos({ db, env: keys, fetchImpl: retry.fetchImpl, log: quiet });
    expect(second.status).toBe("done");
    expect(retry.calls).toHaveLength(1);
    expect(state.media).toHaveLength(manifest.photos.length);
  });

  it("keeps the owner's own hero photo and adds missing categories", async () => {
    const { db, state } = fakeDb({ media: [{ publicId: "verdant-villa/mine", isHero: true }], categories: ["rooms"] });
    await importStarterPhotos({ db, env: keys, fetchImpl: fakeCloudinary().fetchImpl, log: quiet });
    expect(state.media.filter((m) => m.isHero)).toHaveLength(1);
    expect(state.media[0].publicId).toBe("verdant-villa/mine");
    expect(state.categories.map((c) => c.slug)).toEqual(expect.arrayContaining(["rooms", "garden"]));
    expect(state.media.at(-1)!.sortOrder).toBeGreaterThan(1);
  });
});
