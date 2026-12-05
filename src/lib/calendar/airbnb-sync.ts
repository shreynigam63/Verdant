import "server-only";
import { db } from "@/lib/db";
import { addDays, fromISO, todayIST, toISO } from "@/lib/pricing/dates";
import { parseIcs } from "./ical";
import { isAirbnbCalendarUrl, mapAirbnbEvents } from "./airbnb-map";

export type SyncResult = { status: "not-set" | "skipped" | "ok" | "error"; count?: number; error?: string };

const MAX_BYTES = 3 * 1024 * 1024;

/**
 * Copies booked dates from the owner's Airbnb calendar link into our calendar.
 * Runs at most once per `maxAgeMinutes` (even if many visitors trigger it at once). Never throws.
 */
export async function syncAirbnb(opts: { force?: boolean; maxAgeMinutes?: number; fetchImpl?: typeof fetch } = {}): Promise<SyncResult> {
  const { force = false, maxAgeMinutes = 15, fetchImpl = fetch } = opts;
  try {
    const s = await db.bookingSettings.findUnique({ where: { id: 1 } });
    if (!s?.airbnbIcalUrl) return { status: "not-set" };

    // "Claim" this sync so two requests don't run it at the same time.
    const threshold = new Date(Date.now() - (force ? 20_000 : maxAgeMinutes * 60_000));
    const claimed = await db.bookingSettings.updateMany({
      where: { id: 1, OR: [{ airbnbSyncedAt: null }, { airbnbSyncedAt: { lt: threshold } }] },
      data: { airbnbSyncedAt: new Date() },
    });
    if (claimed.count === 0) return { status: "skipped" };

    try {
      if (!isAirbnbCalendarUrl(s.airbnbIcalUrl)) throw new Error("The saved link isn't an Airbnb calendar link.");
      const res = await fetchImpl(s.airbnbIcalUrl, {
        headers: { "User-Agent": "VerdantVilla-CalendarSync/1.0", Accept: "text/calendar, */*" },
        signal: AbortSignal.timeout(15_000),
        cache: "no-store",
      });
      if (!res.ok) throw new Error(res.status === 404 ? "Airbnb says this calendar link doesn't exist. Please copy it again from Airbnb." : `Airbnb didn't respond properly (error ${res.status}). We'll try again soon.`);
      const text = await res.text();
      if (text.length > MAX_BYTES) throw new Error("The calendar from Airbnb is unexpectedly large.");
      if (!/BEGIN:VCALENDAR/i.test(text)) throw new Error("That link didn't return a calendar. Please copy the export link from Airbnb again.");

      const today = todayIST();
      const direct = await db.calendarBlock.findMany({ where: { source: "DIRECT", endDate: { gt: fromISO(today) } }, select: { startDate: true, endDate: true } });
      const rows = mapAirbnbEvents(parseIcs(text), { today, direct: direct.map((d) => ({ start: toISO(d.startDate), end: toISO(d.endDate) })) });

      await db.$transaction([
        db.calendarBlock.deleteMany({ where: { source: "AIRBNB" } }),
        db.calendarBlock.createMany({
          data: rows.map((r) => ({ source: "AIRBNB" as const, kind: r.kind, startDate: fromISO(r.start), endDate: fromISO(r.end), externalUid: r.externalUid, note: r.note })),
        }),
        db.bookingSettings.update({ where: { id: 1 }, data: { airbnbSyncOkAt: new Date(), airbnbSyncError: null, airbnbEventCount: rows.length } }),
      ]);
      return { status: "ok", count: rows.length };
    } catch (e) {
      const msg = (e as Error).name === "TimeoutError" ? "Airbnb took too long to answer. We'll try again soon." : (e as Error).message;
      await db.bookingSettings.update({ where: { id: 1 }, data: { airbnbSyncError: msg.slice(0, 300) } });
      console.warn("[airbnb sync]", msg);
      return { status: "error", error: msg };
    }
  } catch (e) {
    console.warn("[airbnb sync] failed:", (e as Error).message);
    return { status: "error", error: "Something went wrong while syncing." };
  }
}

/** Used when we only need "fresh enough" data, e.g. before showing the calendar. */
export function syncAirbnbIfStale(maxAgeMinutes = 15) {
  return syncAirbnb({ maxAgeMinutes });
}

/** How many days of past bookings to keep in the calendar we share with Airbnb. */
export const EXPORT_PAST_DAYS = 30;
export const exportFrom = () => fromISO(addDays(todayIST(), -EXPORT_PAST_DAYS));
