// The one place where prices are worked out. Used by the public Availability page
// (in the browser, for an instant quote), by booking requests (on the server, to
// double-check) and by the dashboard's price preview.
//
// Price of a night:  special date price → otherwise season price → otherwise weekday/weekend price.
// Friday and Saturday nights count as the weekend.
import { addDays, addMonths, diffDays, formatDay, isISODate, isWeekendNight, nightsOf, type ISODate } from "./dates";
import { formatINR } from "./format";

export type SeasonRule = { id?: number; name: string; start: ISODate; end: ISODate; weekdayPrice: number; weekendPrice: number; minNights: number | null };
export type DateRule = { date: ISODate; price: number; minNights: number | null; label: string };

export type PricingConfig = {
  weekdayPrice: number;
  weekendPrice: number;
  minNights: number;
  baseGuests: number;
  extraGuestPrice: number;
  cleaningFee: number;
  securityDeposit: number;
  maxGuests: number;
  seasons: SeasonRule[];
  dates: DateRule[];
};

export type RateKind = "special" | "season" | "weekend" | "weekday";
export type NightRate = { date: ISODate; price: number; kind: RateKind; label: string };

export const MAX_NIGHTS = 30;

/** The Availability page only appears once both base prices are filled in. */
export function pricesReady(c: Pick<PricingConfig, "weekdayPrice" | "weekendPrice">): boolean {
  return c.weekdayPrice > 0 && c.weekendPrice > 0;
}

export function seasonFor(c: PricingConfig, d: ISODate): SeasonRule | undefined {
  return c.seasons.find((s) => s.start <= d && d <= s.end);
}

export function nightRate(c: PricingConfig, d: ISODate): NightRate {
  const special = c.dates.find((x) => x.date === d);
  if (special) return { date: d, price: special.price, kind: "special", label: special.label || "Special date" };
  const weekend = isWeekendNight(d);
  const season = seasonFor(c, d);
  if (season) {
    return { date: d, price: weekend ? season.weekendPrice : season.weekdayPrice, kind: "season", label: `${season.name} ${weekend ? "weekend" : "weekday"} night` };
  }
  return weekend ? { date: d, price: c.weekendPrice, kind: "weekend", label: "Weekend night" } : { date: d, price: c.weekdayPrice, kind: "weekday", label: "Weekday night" };
}

/** Minimum stay is set by the check-in night: special date → season → base. */
export function minNightsFor(c: PricingConfig, checkIn: ISODate): number {
  const special = c.dates.find((x) => x.date === checkIn);
  const m = special?.minNights ?? seasonFor(c, checkIn)?.minNights ?? c.minNights;
  return Math.max(1, m || 1);
}

/** The bookable range: from today up to the last night inside the booking window. */
export function bookingWindow(today: ISODate, months: number): { today: ISODate; lastNight: ISODate } {
  return { today, lastNight: addDays(addMonths(today, Math.max(1, months)), -1) };
}

/** Nights that are taken, from blocks whose endDate is the check-out day. */
export function busyNights(blocks: { start: ISODate; end: ISODate }[], from?: ISODate, to?: ISODate): Set<ISODate> {
  const out = new Set<ISODate>();
  for (const b of blocks) {
    let d = from && b.start < from ? from : b.start;
    const end = to && b.end > addDays(to, 1) ? addDays(to, 1) : b.end;
    for (; d < end; d = addDays(d, 1)) out.add(d);
  }
  return out;
}

export type QuoteLine = { label: string; detail: string; amount: number };

export type Quote = {
  ok: true;
  checkIn: ISODate;
  checkOut: ISODate;
  nights: number;
  guests: number;
  rates: NightRate[];
  nightsTotal: number;
  extraGuests: number;
  extraGuestTotal: number;
  cleaningFee: number;
  total: number;
  securityDeposit: number;
  minNights: number;
  lines: QuoteLine[];
};

export type QuoteError = { ok: false; error: string; field: "dates" | "guests" };

export type QuoteInput = { checkIn: unknown; checkOut: unknown; guests: unknown };

/** Checks a stay and prices it. Returns a friendly error message if the stay isn't possible. */
export function quote(c: PricingConfig, busy: ReadonlySet<ISODate>, input: QuoteInput, win: { today: ISODate; lastNight: ISODate }): Quote | QuoteError {
  const fail = (error: string, field: QuoteError["field"] = "dates"): QuoteError => ({ ok: false, error, field });
  const { checkIn, checkOut } = input;
  if (!isISODate(checkIn) || !isISODate(checkOut)) return fail("Please choose your check-in and check-out dates.");
  if (checkOut <= checkIn) return fail("Check-out must be after check-in.");
  if (checkIn < win.today) return fail("Check-in can't be in the past.");
  if (addDays(checkOut, -1) > win.lastNight) return fail(`We're taking bookings for stays up to ${formatDay(addDays(win.lastNight, 1))}.`);

  const nights = diffDays(checkIn, checkOut);
  if (nights > MAX_NIGHTS) return fail(`For stays longer than ${MAX_NIGHTS} nights, please contact us directly.`);

  const dates = nightsOf(checkIn, checkOut);
  if (dates.some((d) => busy.has(d))) return fail("Some of these nights are already booked. Please choose other dates.");

  const rates = dates.map((d) => nightRate(c, d));
  if (rates.some((r) => !(r.price > 0))) return fail("Some of these nights aren't open for booking yet. Please contact us.");

  const minNights = minNightsFor(c, checkIn);
  if (nights < minNights) return fail(`The minimum stay for these dates is ${minNights} nights.`);

  const guests = Number(input.guests);
  if (!Number.isInteger(guests) || guests < 1 || guests > c.maxGuests) return fail(`Please choose between 1 and ${c.maxGuests} guests.`, "guests");

  // Group nights with the same label and price: "2 × Weekday night".
  const groups = new Map<string, { label: string; price: number; count: number }>();
  for (const r of rates) {
    const key = `${r.label}|${r.price}`;
    const g = groups.get(key) ?? { label: r.label, price: r.price, count: 0 };
    g.count++;
    groups.set(key, g);
  }
  const lines: QuoteLine[] = [...groups.values()].map((g) => ({
    label: `${g.count} × ${g.label}`,
    detail: `${formatINR(g.price)} per night`,
    amount: g.price * g.count,
  }));
  const nightsTotal = rates.reduce((sum, r) => sum + r.price, 0);

  const extraGuests = c.extraGuestPrice > 0 ? Math.max(0, guests - c.baseGuests) : 0;
  const extraGuestTotal = extraGuests * c.extraGuestPrice * nights;
  if (extraGuestTotal > 0) {
    lines.push({
      label: `Extra guest${extraGuests === 1 ? "" : "s"} (above ${c.baseGuests})`,
      detail: `${extraGuests} × ${formatINR(c.extraGuestPrice)} × ${nights} night${nights === 1 ? "" : "s"}`,
      amount: extraGuestTotal,
    });
  }
  const cleaningFee = Math.max(0, c.cleaningFee);
  if (cleaningFee > 0) lines.push({ label: "Cleaning fee", detail: "One-time", amount: cleaningFee });

  return {
    ok: true,
    checkIn,
    checkOut,
    nights,
    guests,
    rates,
    nightsTotal,
    extraGuests,
    extraGuestTotal,
    cleaningFee,
    total: nightsTotal + extraGuestTotal + cleaningFee,
    securityDeposit: Math.max(0, c.securityDeposit),
    minNights,
    lines,
  };
}

/** Plain-text summary of a quote, for WhatsApp messages and alerts. */
export function quoteSummary(q: Quote): string[] {
  const out = q.lines.map((l) => `${l.label}: ${formatINR(l.amount)}`);
  out.push(`Total: ${formatINR(q.total)}`);
  if (q.securityDeposit > 0) out.push(`Refundable security deposit: ${formatINR(q.securityDeposit)}`);
  return out;
}

/** Seasons may not overlap, so it's always clear which price applies. Returns the clashing season, if any. */
export function seasonClash(seasons: SeasonRule[], s: { start: ISODate; end: ISODate; id?: number }): SeasonRule | undefined {
  return seasons.find((x) => (s.id === undefined || x.id !== s.id) && x.start <= s.end && s.start <= x.end);
}
