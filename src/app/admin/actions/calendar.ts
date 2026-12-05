"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import { findClash } from "@/lib/booking";
import { fieldErrors, formValues, type FormState } from "@/lib/validation";
import { diffDays, formatDay, fromISO, isISODate, toISO } from "@/lib/pricing/dates";
import { isAirbnbCalendarUrl } from "@/lib/calendar/airbnb-map";
import { syncAirbnb, type SyncResult } from "@/lib/calendar/airbnb-sync";

function refresh() {
  revalidatePath("/", "layout");
}

function describeBlock(b: { source: string; kind: string; startDate: Date; endDate: Date; guestName: string }) {
  const who = b.source === "AIRBNB" ? (b.kind === "BOOKED" ? "an Airbnb booking" : "dates blocked on Airbnb") : b.kind === "BOOKED" ? `a booking${b.guestName ? ` for ${b.guestName}` : ""}` : "blocked dates";
  return `${who} (${formatDay(toISO(b.startDate), { year: false })} → ${formatDay(toISO(b.endDate), { year: false })})`;
}

export async function addBlock(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const schema = z
    .object({
      start: z.string().trim().refine(isISODate, "Choose the first night (check-in)"),
      end: z.string().trim().refine(isISODate, "Choose the check-out day"),
      kind: z.enum(["BOOKED", "BLOCKED"]),
      guestName: z.string().trim().max(100).optional().default(""),
      note: z.string().trim().max(500).optional().default(""),
    })
    .refine((b) => b.end > b.start, { path: ["end"], message: "Check-out must be after check-in" })
    .refine((b) => diffDays(b.start, b.end) <= 366, { path: ["end"], message: "That's more than a year" });
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, message: "Please fix the highlighted fields.", errors: fieldErrors(parsed.error), values: formValues(fd) };
  const b = parsed.data;
  const clash = await findClash(b.start, b.end);
  if (clash) return { ok: false, message: `These dates overlap ${describeBlock(clash)}. Remove that first, or pick other dates.`, values: formValues(fd) };
  await db.calendarBlock.create({ data: { source: "DIRECT", kind: b.kind, startDate: fromISO(b.start), endDate: fromISO(b.end), guestName: b.guestName, note: b.note } });
  refresh();
  return { ok: true, message: b.kind === "BOOKED" ? "Booking added ✓ Airbnb will block these dates at its next check (usually within a few hours)." : "Dates blocked ✓ Airbnb will block them too at its next check." };
}

export async function deleteBlock(id: number) {
  await requireAdmin();
  const block = await db.calendarBlock.findUnique({ where: { id } });
  if (!block || block.source !== "DIRECT") return;
  await db.$transaction([
    db.calendarBlock.delete({ where: { id } }),
    ...(block.bookingRequestId ? [db.bookingRequest.update({ where: { id: block.bookingRequestId }, data: { status: "CANCELLED" } })] : []),
  ]);
  refresh();
}

function syncMessage(r: SyncResult): { ok: boolean; message: string } {
  if (r.status === "ok") return { ok: true, message: `Synced ✓ ${r.count} booked or blocked stay${r.count === 1 ? "" : "s"} copied from Airbnb.` };
  if (r.status === "skipped") return { ok: true, message: "Synced a moment ago. Try again in a minute." };
  if (r.status === "not-set") return { ok: false, message: "Paste your Airbnb calendar link first." };
  return { ok: false, message: r.error ?? "Sync failed." };
}

export async function saveAirbnbUrl(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const url = String(fd.get("airbnbIcalUrl") ?? "").trim();
  if (url && !isAirbnbCalendarUrl(url)) {
    return { ok: false, message: "That doesn't look like an Airbnb calendar link. It should start with https://www.airbnb… and end with .ics?s=…", errors: { airbnbIcalUrl: "Not an Airbnb calendar link" }, values: { airbnbIcalUrl: url } };
  }
  await db.bookingSettings.upsert({
    where: { id: 1 },
    create: { id: 1, airbnbIcalUrl: url },
    update: { airbnbIcalUrl: url, airbnbSyncedAt: null, airbnbSyncError: null, ...(url ? {} : { airbnbSyncOkAt: null, airbnbEventCount: 0 }) },
  });
  if (!url) {
    await db.calendarBlock.deleteMany({ where: { source: "AIRBNB" } });
    refresh();
    return { ok: true, message: "Airbnb calendar disconnected. Airbnb dates were removed from your calendar." };
  }
  const r = await syncAirbnb({ force: true });
  refresh();
  return { ...syncMessage(r), values: { airbnbIcalUrl: url } };
}

export async function syncAirbnbNow(): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  const r = await syncAirbnb({ force: true });
  refresh();
  return syncMessage(r);
}

/** Makes a new private link for Airbnb (the old one stops working). */
export async function newExportLink() {
  await requireAdmin();
  await db.bookingSettings.update({ where: { id: 1 }, data: { icalExportToken: randomUUID() } });
  revalidatePath("/admin/calendar");
}
