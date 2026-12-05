import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { db } from "@/lib/db";

export const getHero = cache(async () => {
  await connection();
  return (
    (await db.mediaItem.findFirst({ where: { isHero: true, kind: { in: ["IMAGE", "VIDEO"] } } })) ??
    (await db.mediaItem.findFirst({ where: { kind: "IMAGE" }, orderBy: { sortOrder: "asc" } }))
  );
});

export const getImages = cache(async () => {
  await connection();
  return db.mediaItem.findMany({
    where: { kind: "IMAGE" },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    include: { category: true },
  });
});

export const getCategories = cache(async () => {
  await connection();
  return db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
});

export const getVideos = cache(async () => {
  await connection();
  return db.mediaItem.findMany({
    where: { kind: { in: ["VIDEO", "EMBED"] } },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });
});

export const hasVideos = cache(async () => {
  await connection();
  return (await db.mediaItem.count({ where: { kind: { in: ["VIDEO", "EMBED"] } } })) > 0;
});
