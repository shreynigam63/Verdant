// Builds "what prices would look like if you saved this form" for the dashboard's
// before/after previews. Each function takes the saved settings plus the form's current
// values and returns a changed copy, or null while the form isn't filled in properly.
import { addDays, diffDays, isISODate } from "./dates";
import type { CampaignRule, PricingConfig, PricingRules } from "./engine";

export type FormRecord = Record<string, string | undefined>;

/** Whole number ≥ min, or NaN. Empty counts as NaN unless `empty` is given. */
function int(v: string | undefined, min = 0, empty?: number): number {
  if (v == null || v.trim() === "") return empty ?? NaN;
  const n = Number(v);
  return Number.isInteger(n) && n >= min ? n : NaN;
}
const ok = (...ns: number[]) => ns.every((n) => !Number.isNaN(n));
const on = (v: string | undefined) => v === "on" || v === "true" || v === "1";

export function draftBase(c: PricingConfig, v: FormRecord): PricingConfig | null {
  const weekdayPrice = int(v.weekdayPrice, 1);
  const weekendPrice = int(v.weekendPrice, 1);
  const minNights = int(v.minNights, 1);
  const baseGuests = int(v.baseGuests, 1);
  const extraGuestPrice = int(v.extraGuestPrice, 0, 0);
  const cleaningFee = int(v.cleaningFee, 0, 0);
  if (!ok(weekdayPrice, weekendPrice, minNights, baseGuests, extraGuestPrice, cleaningFee)) return null;
  return { ...c, weekdayPrice, weekendPrice, minNights, baseGuests, extraGuestPrice, cleaningFee };
}

export function draftSeason(c: PricingConfig, v: FormRecord): PricingConfig | null {
  const weekdayPrice = int(v.weekdayPrice, 1);
  const weekendPrice = int(v.weekendPrice, 1);
  const minNights = int(v.minNights, 1, 0);
  if (!ok(weekdayPrice, weekendPrice, minNights) || !isISODate(v.start) || !isISODate(v.end) || v.end < v.start) return null;
  const id = v.id ? Number(v.id) : undefined;
  const season = { id, name: v.name?.trim() || "New season", start: v.start, end: v.end, weekdayPrice, weekendPrice, minNights: minNights || null };
  return { ...c, seasons: [...c.seasons.filter((s) => id === undefined || s.id !== id), season].sort((a, b) => a.start.localeCompare(b.start)) };
}

export function draftDates(c: PricingConfig, v: FormRecord): PricingConfig | null {
  const price = int(v.price, 1);
  const minNights = int(v.minNights, 1, 0);
  const to = v.to ? v.to : v.from;
  if (!ok(price, minNights) || !isISODate(v.from) || !isISODate(to) || to < v.from || diffDays(v.from, to) >= 62) return null;
  const nights: string[] = [];
  for (let d = v.from; d <= to; d = addDays(d, 1)) nights.push(d);
  const label = v.label?.trim() ?? "";
  return {
    ...c,
    dates: [...c.dates.filter((x) => !nights.includes(x.date)), ...nights.map((date) => ({ date, price, minNights: minNights || null, label }))],
  };
}

export function draftRules(c: PricingConfig, v: FormRecord): PricingConfig | null {
  const rules: PricingRules = {
    lastMinute: { enabled: on(v.lastMinuteEnabled), days: int(v.lastMinuteDays, 0), percent: int(v.lastMinutePercent, 0) },
    longStay: { enabled: on(v.longStayEnabled), nights: int(v.longStayNights, 2), percent: int(v.longStayPercent, 0) },
    demand: { enabled: on(v.demandEnabled), freeBelow: int(v.demandFreeBelow, 1), percent: int(v.demandPercent, 0) },
    minNightPrice: int(v.minNightPrice, 0, 0),
  };
  const nums = [rules.lastMinute.days, rules.lastMinute.percent, rules.longStay.nights, rules.longStay.percent, rules.demand.freeBelow, rules.demand.percent, rules.minNightPrice];
  if (!ok(...nums) || rules.lastMinute.percent > 90 || rules.longStay.percent > 90 || rules.demand.percent > 100 || rules.demand.freeBelow > 100) return null;
  return { ...c, rules };
}

/** The offer as the engine sees it, or null while the form is incomplete. */
export function campaignFromForm(v: FormRecord): CampaignRule | null {
  const value = int(v.discountValue, 1);
  const type = v.discountType === "AMOUNT" ? "amount" : "percent";
  if (!ok(value) || (type === "percent" && value > 90)) return null;
  const stayFrom = isISODate(v.stayFrom) ? v.stayFrom : null;
  const stayUntil = isISODate(v.stayUntil) ? v.stayUntil : null;
  if (stayFrom && stayUntil && stayUntil < stayFrom) return null;
  return { id: v.id ? Number(v.id) : undefined, name: v.name?.trim() || "This offer", stayFrom, stayUntil, type, value, code: v.promoCode?.trim().toUpperCase() || null };
}

/** Previews an offer as if it were live now (and, for a promo code, as if every guest used it). */
export function draftCampaign(c: PricingConfig, v: FormRecord): PricingConfig | null {
  const k = campaignFromForm(v);
  if (!k) return null;
  return { ...c, campaigns: [...(c.campaigns ?? []).filter((x) => k.id === undefined || x.id !== k.id), k] };
}
