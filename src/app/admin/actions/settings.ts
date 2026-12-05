"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import { DEFAULT_SETTINGS } from "@/lib/defaults";

const url = z.string().trim().url("Must be a full link starting with https://").max(500);
const text = (max: number) => z.string().trim().max(max);

const schema = z.object({
  villaName: text(80).min(2),
  tagline: text(200).min(2),
  intro: text(2000).min(10),
  address: text(300).min(5),
  mapsUrl: url,
  mapsQuery: text(300).min(3),
  whatsappNumber: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length >= 11 && v.length <= 15, "Include the country code, e.g. 919967984948"),
  phoneDisplay: text(30).min(5),
  email: z.email().max(200),
  instagramUrl: url,
  googleReviewsUrl: url,
  maxGuests: z.coerce.number().int().min(1).max(100),
  bedrooms: z.coerce.number().int().min(1).max(50),
  amenities: z.string().transform((v) =>
    v
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 40),
  ),
  checkInTime: text(30),
  checkOutTime: text(30),
  houseRules: text(4000),
  seoDescription: text(300).min(20),
});

export type SettingsFormState = { ok: boolean; message?: string; errors?: Record<string, string>; values?: Record<string, string> };

export async function saveSettings(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  await requireAdmin();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    const values: Record<string, string> = {};
    for (const [k, v] of formData.entries()) if (typeof v === "string") values[k] = v;
    return { ok: false, message: "Please fix the highlighted fields.", errors, values };
  }
  await db.siteSettings.upsert({
    where: { id: 1 },
    create: { id: 1, ...DEFAULT_SETTINGS, ...parsed.data },
    update: parsed.data,
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved ✓ Your website is updated." };
}
