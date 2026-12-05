import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { addDays, fromISO, todayIST, toISO, type ISODate } from "@/lib/pricing/dates";
import { bookingWindow, busyNights, pricesReady, type PricingConfig } from "@/lib/pricing/engine";

/** The single BookingSettings row (created on first use). */
export const getBookingSettings = cache(async () => {
  await connection();
  return (
    (await db.bookingSettings.findUnique({ where: { id: 1 } })) ??
    (await db.bookingSettings.upsert({ where: { id: 1 }, create: { id: 1, baseGuests: (await getSettings()).maxGuests }, update: {} }))
  );
});

/** Everything the price calculator needs, in a form that can also be sent to the browser. */
export const getPricingConfig = cache(async (): Promise<PricingConfig> => {
  const [b, s] = await Promise.all([getBookingSettings(), getSettings()]);
  const since = fromISO(addDays(todayIST(), -1));
  const [seasons, dates] = await Promise.all([
    db.season.findMany({ where: { endDate: { gte: since } }, orderBy: { startDate: "asc" } }),
    db.datePrice.findMany({ where: { date: { gte: since } }, orderBy: { date: "asc" } }),
  ]);
  return {
    weekdayPrice: b.weekdayPrice,
    weekendPrice: b.weekendPrice,
    minNights: b.minNights,
    baseGuests: b.baseGuests,
    extraGuestPrice: b.extraGuestPrice,
    cleaningFee: b.cleaningFee,
    securityDeposit: b.securityDeposit,
    maxGuests: s.maxGuests,
    seasons: seasons.map((x) => ({ id: x.id, name: x.name, start: toISO(x.startDate), end: toISO(x.endDate), weekdayPrice: x.weekdayPrice, weekendPrice: x.weekendPrice, minNights: x.minNights })),
    dates: dates.map((x) => ({ date: toISO(x.date), price: x.price, minNights: x.minNights, label: x.label })),
  };
});

/** True once the owner has entered weekday and weekend prices. */
export async function availabilityEnabled(): Promise<boolean> {
  return pricesReady(await getBookingSettings());
}

export async function getWindow() {
  const b = await getBookingSettings();
  return bookingWindow(todayIST(), b.bookingWindowMonths);
}

/** Blocks that touch the given nights (from … to, inclusive). */
export async function getBlocks(from: ISODate, to: ISODate) {
  return db.calendarBlock.findMany({
    where: { startDate: { lte: fromISO(to) }, endDate: { gt: fromISO(from) } },
    orderBy: { startDate: "asc" },
    include: { bookingRequest: { select: { id: true, guests: true, total: true } } },
  });
}

/** Booked / blocked nights between two dates, as "YYYY-MM-DD" strings. */
export async function getBusyNights(from: ISODate, to: ISODate): Promise<Set<ISODate>> {
  const blocks = await getBlocks(from, to);
  return busyNights(blocks.map((b) => ({ start: toISO(b.startDate), end: toISO(b.endDate) })), from, to);
}

/** The first block that overlaps a stay (checkIn … checkOut), if any. */
export async function findClash(checkIn: ISODate, checkOut: ISODate, ignoreBlockId?: number) {
  return db.calendarBlock.findFirst({
    where: {
      startDate: { lt: fromISO(checkOut) },
      endDate: { gt: fromISO(checkIn) },
      ...(ignoreBlockId ? { id: { not: ignoreBlockId } } : {}),
    },
    orderBy: { startDate: "asc" },
  });
}
