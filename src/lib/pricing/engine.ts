// The one place where prices are worked out. Used by the public Availability page
// (in the browser, for an instant quote), by booking requests (on the server, to
// double-check) and by the dashboard's price previews.
//
// 1. Base price of a night: special date → otherwise season → otherwise weekday/weekend.
//    Friday and Saturday nights count as the weekend.
// 2. High-demand increase: +X% when fewer than Y% of that month's nights are still free.
// 3. Discounts: last-minute, long-stay and offers / promo codes. Only the single
//    biggest one applies. Discounts come off the nightly villa price only.
// 4. Floor: discounts never take a night below the owner's minimum night price.
import { addDays, addMonths, diffDays, formatDay, isISODate, isWeekendNight, monthStart, nightsOf, type ISODate } from "./dates";
import { formatINR, formatSignedINR } from "./format";

export type SeasonRule = { id?: number; name: string; start: ISODate; end: ISODate; weekdayPrice: number; weekendPrice: number; minNights: number | null };
export type DateRule = { date: ISODate; price: number; minNights: number | null; label: string };

export type PricingRules = {
  lastMinute: { enabled: boolean; days: number; percent: number };
  longStay: { enabled: boolean; nights: number; percent: number };
  demand: { enabled: boolean; freeBelow: number; percent: number };
  /** ₹ — discounts never take a night below this. 0 = no floor. */
  minNightPrice: number;
};

/** An offer. Percent offers come off the nights inside the stay dates; amount offers come off the whole stay. */
export type CampaignRule = {
  id?: number;
  name: string;
  stayFrom: ISODate | null;
  stayUntil: ISODate | null;
  type: "percent" | "amount";
  value: number;
  code: string | null;
};

export const NO_RULES: PricingRules = {
  lastMinute: { enabled: false, days: 3, percent: 10 },
  longStay: { enabled: false, nights: 4, percent: 10 },
  demand: { enabled: false, freeBelow: 25, percent: 10 },
  minNightPrice: 0,
};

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
  rules?: PricingRules;
  /** Offers that apply automatically (live now, no promo code). */
  campaigns?: CampaignRule[];
};

export type Window = { today: ISODate; lastNight: ISODate };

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

/** Step 1: the base price of a night. */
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
export function bookingWindow(today: ISODate, months: number): Window {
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

const pct = (amount: number, percent: number) => Math.round((amount * percent) / 100);
const rulesOf = (c: PricingConfig) => c.rules ?? NO_RULES;

/**
 * Share (0–1) of a month's bookable nights that are still free, or null if none of
 * the month is bookable. Bookable = from today up to the end of the booking window.
 */
export function monthFreeShare(busy: ReadonlySet<ISODate>, month: ISODate, win: Window): number | null {
  const first = month < win.today ? win.today : month;
  const monthEnd = addDays(addMonths(month, 1), -1);
  const last = monthEnd > win.lastNight ? win.lastNight : monthEnd;
  let total = 0;
  let free = 0;
  for (let d = first; d <= last; d = addDays(d, 1)) {
    total++;
    if (!busy.has(d)) free++;
  }
  return total ? free / total : null;
}

/** Step 2: the high-demand increase (in %) for a night, or 0. */
export function demandBoost(c: PricingConfig, d: ISODate, busy: ReadonlySet<ISODate>, win: Window): number {
  const r = rulesOf(c).demand;
  if (!r.enabled || r.percent <= 0) return 0;
  const share = monthFreeShare(busy, monthStart(d), win);
  return share !== null && share * 100 < r.freeBelow ? r.percent : 0;
}

export type PricedNight = NightRate & { base: number; demand: boolean };

/** Steps 1 and 2: base price plus any high-demand increase. */
export function pricedNight(c: PricingConfig, d: ISODate, busy: ReadonlySet<ISODate>, win: Window): PricedNight {
  const rate = nightRate(c, d);
  const boost = rate.price > 0 ? demandBoost(c, d, busy, win) : 0;
  return { ...rate, base: rate.price, price: rate.price + pct(rate.price, boost), demand: boost > 0 };
}

export function campaignCovers(k: CampaignRule, d: ISODate): boolean {
  return (!k.stayFrom || d >= k.stayFrom) && (!k.stayUntil || d <= k.stayUntil);
}

/** "15% off" / "₹2,000 off your stay", plus the stay dates if any. */
export function describeCampaign(k: Pick<CampaignRule, "type" | "value" | "stayFrom" | "stayUntil">): string {
  const off = k.type === "percent" ? `${k.value}% off` : `${formatINR(k.value)} off your stay`;
  const f = (d: ISODate) => formatDay(d, { weekday: false, year: false });
  if (k.stayFrom && k.stayUntil) return `${off} for stays ${f(k.stayFrom)} – ${f(k.stayUntil)}`;
  if (k.stayFrom) return `${off} for stays from ${f(k.stayFrom)}`;
  if (k.stayUntil) return `${off} for stays until ${f(k.stayUntil)}`;
  return off;
}

export type CampaignStatus = "live" | "scheduled" | "ended" | "paused";

/** Whether an offer is on the website today (dates are inclusive, in Indian time). */
export function campaignStatus(k: { active: boolean; showFrom: ISODate; showUntil: ISODate }, today: ISODate): CampaignStatus {
  if (!k.active) return "paused";
  if (today < k.showFrom) return "scheduled";
  if (today > k.showUntil) return "ended";
  return "live";
}

export type DisplayNight = PricedNight & { full: number; deal: string | null };

/**
 * The price shown in a calendar cell: base + demand, less the bigger of the last-minute
 * discount (for nights within the last-minute window) and the best percent offer covering
 * the night. `full` is the price before that discount, for a struck-through display.
 */
export function displayNight(c: PricingConfig, d: ISODate, busy: ReadonlySet<ISODate>, win: Window, promo?: CampaignRule | null): DisplayNight {
  const n = pricedNight(c, d, busy, win);
  const r = rulesOf(c);
  let best = 0;
  let deal: string | null = null;
  if (r.lastMinute.enabled && r.lastMinute.percent > 0 && d <= addDays(win.today, r.lastMinute.days)) {
    best = r.lastMinute.percent;
    deal = "Last-minute deal";
  }
  for (const k of [...(c.campaigns ?? []), ...(promo ? [promo] : [])]) {
    if (k.type === "percent" && k.value > best && campaignCovers(k, d)) {
      best = k.value;
      deal = k.name;
    }
  }
  if (!best || n.price <= 0) return { ...n, full: n.price, deal: null };
  const floor = r.minNightPrice > 0 ? Math.min(n.price, r.minNightPrice) : 0;
  const price = Math.max(n.price - pct(n.price, best), floor);
  return { ...n, full: n.price, price, deal: price < n.price ? deal : null };
}

export type Discount = {
  kind: "lastMinute" | "longStay" | "campaign";
  label: string;
  amount: number;
  campaignId?: number;
  code?: string | null;
};

/** Step 3 and 4: the single biggest discount the stay qualifies for, capped by the floor. */
export function bestDiscount(c: PricingConfig, nights: PricedNight[], checkIn: ISODate, win: Window, promo?: CampaignRule | null): Discount | null {
  const r = rulesOf(c);
  const total = nights.reduce((s, n) => s + n.price, 0);
  const options: Discount[] = [];
  if (r.lastMinute.enabled && r.lastMinute.percent > 0 && checkIn <= addDays(win.today, r.lastMinute.days)) {
    options.push({ kind: "lastMinute", label: `Last-minute discount (${r.lastMinute.percent}%)`, amount: pct(total, r.lastMinute.percent) });
  }
  if (r.longStay.enabled && r.longStay.percent > 0 && nights.length >= r.longStay.nights) {
    options.push({ kind: "longStay", label: `Long-stay discount (${r.longStay.percent}%)`, amount: pct(total, r.longStay.percent) });
  }
  for (const k of [...(c.campaigns ?? []), ...(promo ? [promo] : [])]) {
    const covered = nights.filter((n) => campaignCovers(k, n.date)).reduce((s, n) => s + n.price, 0);
    if (!covered || k.value <= 0) continue;
    const amount = k.type === "percent" ? pct(covered, Math.min(k.value, 100)) : Math.min(k.value, covered);
    const what = k.type === "percent" ? `${k.value}%` : `${formatINR(k.value)} off`;
    options.push({ kind: "campaign", label: `${k.name} (${what})`, amount, campaignId: k.id, code: k.code });
  }
  if (!options.length) return null;
  // Biggest saving wins; on a tie the earlier option (automatic rules) is kept.
  const best = options.reduce((a, b) => (b.amount > a.amount ? b : a));
  const floorTotal = r.minNightPrice > 0 ? nights.reduce((s, n) => s + Math.min(n.price, r.minNightPrice), 0) : 0;
  const amount = Math.min(best.amount, Math.max(0, total - floorTotal));
  return amount > 0 ? { ...best, amount } : null;
}

export type QuoteLine = { label: string; detail: string; amount: number };

export type Quote = {
  ok: true;
  checkIn: ISODate;
  checkOut: ISODate;
  nights: number;
  guests: number;
  rates: PricedNight[];
  nightsTotal: number;
  discount: Discount | null;
  extraGuests: number;
  extraGuestTotal: number;
  cleaningFee: number;
  totalBeforeDiscount: number;
  total: number;
  securityDeposit: number;
  minNights: number;
  lines: QuoteLine[];
};

export type QuoteError = { ok: false; error: string; field: "dates" | "guests" };

export type QuoteInput = { checkIn: unknown; checkOut: unknown; guests: unknown };

/** Checks a stay and prices it. Returns a friendly error message if the stay isn't possible. */
export function quote(c: PricingConfig, busy: ReadonlySet<ISODate>, input: QuoteInput, win: Window, opts: { promo?: CampaignRule | null; ignoreBooked?: boolean } = {}): Quote | QuoteError {
  const fail = (error: string, field: QuoteError["field"] = "dates"): QuoteError => ({ ok: false, error, field });
  const { checkIn, checkOut } = input;
  if (!isISODate(checkIn) || !isISODate(checkOut)) return fail("Please choose your check-in and check-out dates.");
  if (checkOut <= checkIn) return fail("Check-out must be after check-in.");
  if (checkIn < win.today) return fail("Check-in can't be in the past.");
  if (addDays(checkOut, -1) > win.lastNight) return fail(`We're taking bookings for stays up to ${formatDay(addDays(win.lastNight, 1))}.`);

  const nights = diffDays(checkIn, checkOut);
  if (nights > MAX_NIGHTS) return fail(`For stays longer than ${MAX_NIGHTS} nights, please contact us directly.`);

  const dates = nightsOf(checkIn, checkOut);
  if (!opts.ignoreBooked && dates.some((d) => busy.has(d))) return fail("Some of these nights are already booked. Please choose other dates.");

  const rates = dates.map((d) => pricedNight(c, d, busy, win));
  if (rates.some((r) => !(r.base > 0))) return fail("Some of these nights aren't open for booking yet. Please contact us.");

  const minNights = minNightsFor(c, checkIn);
  if (nights < minNights) return fail(`The minimum stay for these dates is ${minNights} nights.`);

  const guests = Number(input.guests);
  if (!Number.isInteger(guests) || guests < 1 || guests > c.maxGuests) return fail(`Please choose between 1 and ${c.maxGuests} guests.`, "guests");

  // Group nights with the same label and price: "2 × Weekday night".
  const groups = new Map<string, { label: string; price: number; count: number }>();
  for (const r of rates) {
    const label = r.demand ? `${r.label} · high demand` : r.label;
    const key = `${label}|${r.price}`;
    const g = groups.get(key) ?? { label, price: r.price, count: 0 };
    g.count++;
    groups.set(key, g);
  }
  const lines: QuoteLine[] = [...groups.values()].map((g) => ({
    label: `${g.count} × ${g.label}`,
    detail: `${formatINR(g.price)} per night`,
    amount: g.price * g.count,
  }));
  const nightsTotal = rates.reduce((sum, r) => sum + r.price, 0);

  const discount = bestDiscount(c, rates, checkIn, win, opts.promo);
  if (discount) lines.push({ label: discount.label, detail: discount.code ? `Code ${discount.code}` : "Applied automatically", amount: -discount.amount });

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

  const totalBeforeDiscount = nightsTotal + extraGuestTotal + cleaningFee;
  return {
    ok: true,
    checkIn,
    checkOut,
    nights,
    guests,
    rates,
    nightsTotal,
    discount,
    extraGuests,
    extraGuestTotal,
    cleaningFee,
    totalBeforeDiscount,
    total: totalBeforeDiscount - (discount?.amount ?? 0),
    securityDeposit: Math.max(0, c.securityDeposit),
    minNights,
    lines,
  };
}

/** Plain-text summary of a quote, for WhatsApp messages and alerts. */
export function quoteSummary(q: Quote): string[] {
  const out = q.lines.map((l) => `${l.label}: ${formatSignedINR(l.amount)}`);
  out.push(`Total: ${formatINR(q.total)}`);
  if (q.securityDeposit > 0) out.push(`Refundable security deposit: ${formatINR(q.securityDeposit)}`);
  return out;
}

/** Seasons may not overlap, so it's always clear which price applies. Returns the clashing season, if any. */
export function seasonClash(seasons: SeasonRule[], s: { start: ISODate; end: ISODate; id?: number }): SeasonRule | undefined {
  return seasons.find((x) => (s.id === undefined || x.id !== s.id) && x.start <= s.end && s.start <= x.end);
}
