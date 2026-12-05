"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { fieldErrors, formValues, type FormState } from "@/lib/validation";
import { addDays, diffDays, fromISO, isISODate, toISO } from "@/lib/pricing/dates";
import { seasonClash } from "@/lib/pricing/engine";
import { formatDay } from "@/lib/pricing/dates";

const rupees = (label: string, min = 0) =>
  z.coerce
    .number({ error: `Enter ${label} in rupees` })
    .int("Whole rupees only")
    .min(min, min > 0 ? `Enter ${label}` : "Can't be negative")
    .max(10_00_000, "That looks too high");
const optionalNights = z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().int().min(1, "At least 1 night").max(30, "At most 30 nights").nullable());
const isoDate = (label: string) => z.string().trim().refine(isISODate, `Choose ${label}`);

function done(message: string) {
  revalidatePath("/", "layout");
  return { ok: true, message } satisfies FormState;
}

export async function saveBasePrices(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const { maxGuests } = await getSettings();
  const schema = z.object({
    weekdayPrice: rupees("the weekday price", 1),
    weekendPrice: rupees("the weekend price", 1),
    minNights: z.coerce.number().int().min(1, "At least 1 night").max(30, "At most 30 nights"),
    baseGuests: z.coerce.number().int().min(1, "At least 1 guest").max(maxGuests, `At most ${maxGuests} (your maximum guests)`),
    extraGuestPrice: rupees("the extra guest charge"),
    cleaningFee: rupees("the cleaning fee"),
    securityDeposit: rupees("the security deposit"),
    bookingWindowMonths: z.coerce.number().int().min(1, "At least 1 month").max(24, "At most 24 months"),
  });
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, message: "Please fix the highlighted fields.", errors: fieldErrors(parsed.error), values: formValues(fd) };
  await db.bookingSettings.upsert({ where: { id: 1 }, create: { id: 1, ...parsed.data }, update: parsed.data });
  return done("Saved ✓ Your prices are live on the website.");
}

export async function saveSeason(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const schema = z
    .object({
      id: z.preprocess((v) => (v ? v : undefined), z.coerce.number().int().optional()),
      name: z.string().trim().min(2, "Give the season a name, e.g. Monsoon").max(60),
      start: isoDate("the first night"),
      end: isoDate("the last night"),
      weekdayPrice: rupees("the weekday price", 1),
      weekendPrice: rupees("the weekend price", 1),
      minNights: optionalNights,
    })
    .refine((s) => s.end >= s.start, { path: ["end"], message: "The last night must be on or after the first night" });
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, message: "Please fix the highlighted fields.", errors: fieldErrors(parsed.error), values: formValues(fd) };
  const s = parsed.data;

  const existing = (await db.season.findMany()).map((x) => ({ id: x.id, name: x.name, start: toISO(x.startDate), end: toISO(x.endDate), weekdayPrice: 0, weekendPrice: 0, minNights: null }));
  const clash = seasonClash(existing, s);
  if (clash) {
    return {
      ok: false,
      message: `These dates overlap “${clash.name}” (${formatDay(clash.start, { year: true })} – ${formatDay(clash.end, { year: true })}). Seasons can't overlap, so it's always clear which price applies.`,
      errors: { start: "Overlaps another season" },
      values: formValues(fd),
    };
  }
  const data = { name: s.name, startDate: fromISO(s.start), endDate: fromISO(s.end), weekdayPrice: s.weekdayPrice, weekendPrice: s.weekendPrice, minNights: s.minNights };
  if (s.id) await db.season.update({ where: { id: s.id }, data });
  else await db.season.create({ data });
  return done(s.id ? "Season updated ✓" : "Season added ✓");
}

export async function deleteSeason(id: number) {
  await requireAdmin();
  await db.season.deleteMany({ where: { id } });
  revalidatePath("/", "layout");
}

export async function saveDatePrices(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const schema = z
    .object({
      from: isoDate("a date"),
      to: z.string().trim().optional().transform((v) => (v ? v : undefined)).refine((v) => v === undefined || isISODate(v), "Choose a valid date"),
      price: rupees("the price", 1),
      minNights: optionalNights,
      label: z.string().trim().max(60).optional().default(""),
    })
    .refine((d) => !d.to || d.to >= d.from, { path: ["to"], message: "Must be on or after the first date" })
    .refine((d) => !d.to || diffDays(d.from, d.to) < 62, { path: ["to"], message: "Up to 2 months at a time. For longer periods, add a season." });
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, message: "Please fix the highlighted fields.", errors: fieldErrors(parsed.error), values: formValues(fd) };
  const d = parsed.data;
  const dates: string[] = [];
  for (let x = d.from; x <= (d.to ?? d.from); x = addDays(x, 1)) dates.push(x);
  await db.$transaction(
    dates.map((x) =>
      db.datePrice.upsert({
        where: { date: fromISO(x) },
        create: { date: fromISO(x), price: d.price, minNights: d.minNights, label: d.label },
        update: { price: d.price, minNights: d.minNights, label: d.label },
      }),
    ),
  );
  return done(dates.length === 1 ? "Special price saved ✓" : `Special price saved for ${dates.length} nights ✓`);
}

export async function deleteDatePrice(date: string) {
  await requireAdmin();
  if (!isISODate(date)) return;
  await db.datePrice.deleteMany({ where: { date: fromISO(date) } });
  revalidatePath("/", "layout");
}
