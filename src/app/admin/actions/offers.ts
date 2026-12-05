"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import { fieldErrors, formValues, type FormState } from "@/lib/validation";
import { fromISO, isISODate, todayIST } from "@/lib/pricing/dates";

function done(message: string): FormState {
  revalidatePath("/", "layout");
  return { ok: true, message };
}

const checkbox = z.preprocess((v) => v === "on" || v === "true", z.boolean());
const whole = (min: number, max: number, what: string) =>
  z.coerce.number({ error: `Enter ${what}` }).int("Whole numbers only").min(min, `At least ${min}`).max(max, `At most ${max}`);
const optionalDate = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || isISODate(v), "Choose a valid date");

export async function saveRules(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const schema = z.object({
    lastMinuteEnabled: checkbox,
    lastMinuteDays: whole(0, 30, "the number of days"),
    lastMinutePercent: whole(1, 90, "a percentage"),
    longStayEnabled: checkbox,
    longStayNights: whole(2, 30, "the number of nights"),
    longStayPercent: whole(1, 90, "a percentage"),
    demandEnabled: checkbox,
    demandFreeBelow: whole(1, 99, "a percentage"),
    demandPercent: whole(1, 100, "a percentage"),
    minNightPrice: z.preprocess((v) => (v === "" || v == null ? 0 : v), whole(0, 10_00_000, "an amount in rupees")),
  });
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, message: "Please fix the highlighted fields.", errors: fieldErrors(parsed.error), values: formValues(fd) };
  await db.bookingSettings.upsert({ where: { id: 1 }, create: { id: 1, ...parsed.data }, update: parsed.data });
  return done("Saved ✓ Your discounts are live on the website.");
}

export async function saveCampaign(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const schema = z
    .object({
      id: z.preprocess((v) => (v ? v : undefined), z.coerce.number().int().optional()),
      name: z.string().trim().min(2, "Give the offer a name, e.g. Monsoon Escape").max(60, "Keep it under 60 characters"),
      discountType: z.enum(["PERCENT", "AMOUNT"]),
      discountValue: z.coerce.number({ error: "Enter the discount" }).int("Whole numbers only").min(1, "Enter the discount"),
      showFrom: z.string().trim().refine(isISODate, "Choose the first day"),
      showUntil: z.string().trim().refine(isISODate, "Choose the last day"),
      stayFrom: optionalDate,
      stayUntil: optionalDate,
      promoCode: z
        .string()
        .trim()
        .toUpperCase()
        .optional()
        .transform((v) => (v ? v : null))
        .refine((v) => v === null || /^[A-Z0-9-]{3,20}$/.test(v), "3–20 letters, numbers or dashes, no spaces"),
      bannerText: z.string().trim().max(200, "Keep it under 200 characters").optional().default(""),
      bannerMediaId: z.preprocess((v) => (v ? v : null), z.coerce.number().int().nullable()),
      showOnSite: checkbox,
    })
    .refine((k) => k.discountType === "AMOUNT" || k.discountValue <= 90, { path: ["discountValue"], message: "Up to 90%" })
    .refine((k) => k.discountType === "PERCENT" || k.discountValue <= 10_00_000, { path: ["discountValue"], message: "That looks too high" })
    .refine((k) => k.showUntil >= k.showFrom, { path: ["showUntil"], message: "Must be on or after the first day" })
    .refine((k) => !k.stayFrom || !k.stayUntil || k.stayUntil >= k.stayFrom, { path: ["stayUntil"], message: "Must be on or after the first night" });
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, message: "Please fix the highlighted fields.", errors: fieldErrors(parsed.error), values: formValues(fd) };
  const k = parsed.data;

  if (k.promoCode) {
    const taken = await db.campaign.findFirst({ where: { promoCode: k.promoCode, ...(k.id ? { id: { not: k.id } } : {}) } });
    if (taken) return { ok: false, message: `The code ${k.promoCode} is already used by “${taken.name}”.`, errors: { promoCode: "Already used" }, values: formValues(fd) };
  }
  if (k.bannerMediaId && !(await db.mediaItem.findFirst({ where: { id: k.bannerMediaId, kind: "IMAGE" } }))) {
    return { ok: false, message: "That photo no longer exists. Please pick another.", errors: { bannerMediaId: "Pick another photo" }, values: formValues(fd) };
  }

  const data = {
    name: k.name,
    discountType: k.discountType,
    discountValue: k.discountValue,
    showFrom: fromISO(k.showFrom),
    showUntil: fromISO(k.showUntil),
    stayFrom: k.stayFrom ? fromISO(k.stayFrom) : null,
    stayUntil: k.stayUntil ? fromISO(k.stayUntil) : null,
    promoCode: k.promoCode,
    bannerText: k.bannerText,
    bannerMediaId: k.bannerMediaId,
    showOnSite: k.showOnSite,
  };
  if (k.id) await db.campaign.update({ where: { id: k.id }, data });
  else await db.campaign.create({ data });

  const today = todayIST();
  const when = k.showFrom > today ? " It will appear automatically on the start day." : k.showUntil < today ? " Note: its dates are already over, so guests won't see it." : "";
  return done(`${k.id ? "Offer updated" : "Offer added"} ✓${when}`);
}

export async function toggleCampaign(id: number) {
  await requireAdmin();
  const k = await db.campaign.findUnique({ where: { id } });
  if (!k) return;
  await db.campaign.update({ where: { id }, data: { active: !k.active } });
  revalidatePath("/", "layout");
}

export async function deleteCampaign(id: number) {
  await requireAdmin();
  await db.campaign.deleteMany({ where: { id } });
  revalidatePath("/", "layout");
}
