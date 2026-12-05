import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { DEFAULT_SETTINGS } from "@/lib/defaults";

export type Settings = typeof DEFAULT_SETTINGS;

/** The owner-editable site settings (cached for the duration of one request). */
export const getSettings = cache(async (): Promise<Settings> => {
  await connection(); // always read fresh data, never bake it in at build time
  const row = await db.siteSettings.findUnique({ where: { id: 1 } });
  if (!row) return DEFAULT_SETTINGS;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, updatedAt, ...rest } = row;
  return rest;
});
