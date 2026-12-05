import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/pricing/dates";
import {
  bestDiscount,
  campaignStatus,
  demandBoost,
  describeCampaign,
  displayNight,
  monthFreeShare,
  NO_RULES,
  pricedNight,
  quote,
  quoteSummary,
  type CampaignRule,
  type PricingConfig,
  type PricingRules,
  type Quote,
} from "@/lib/pricing/engine";
import { campaignFromForm, draftBase, draftCampaign, draftDates, draftRules, draftSeason } from "@/lib/pricing/draft";

// 1 Jan 2027 is a Friday. Weekday nights ₹10,000, weekend (Fri/Sat) nights ₹15,000.
const base: PricingConfig = {
  weekdayPrice: 10000,
  weekendPrice: 15000,
  minNights: 1,
  baseGuests: 8,
  extraGuestPrice: 1000,
  cleaningFee: 2000,
  securityDeposit: 5000,
  maxGuests: 12,
  seasons: [],
  dates: [],
};
const win = { today: "2027-01-01", lastNight: "2027-12-31" };
const none = new Set<string>();

const withRules = (r: Partial<{ [K in keyof PricingRules]: PricingRules[K] extends object ? Partial<PricingRules[K]> : PricingRules[K] }>, c: PricingConfig = base): PricingConfig => ({
  ...c,
  rules: {
    lastMinute: { ...NO_RULES.lastMinute, ...(r.lastMinute ?? {}) },
    longStay: { ...NO_RULES.longStay, ...(r.longStay ?? {}) },
    demand: { ...NO_RULES.demand, ...(r.demand ?? {}) },
    minNightPrice: r.minNightPrice ?? 0,
  },
});
const offer = (o: Partial<CampaignRule>): CampaignRule => ({ id: 1, name: "Monsoon offer", stayFrom: null, stayUntil: null, type: "percent", value: 10, code: null, ...o });
const nightsBusy = (from: string, count: number) => new Set(Array.from({ length: count }, (_, i) => addDays(from, i)));
const ok = (q: ReturnType<typeof quote>): Quote => {
  if (!q.ok) throw new Error(q.error);
  return q;
};

describe("high-demand increase", () => {
  const demand = withRules({ demand: { enabled: true, freeBelow: 25, percent: 10 } });

  it("adds the increase when fewer than the set share of a month's nights are free", () => {
    // February 2027 has 28 nights. 22 taken → 6 free (21%).
    const busy = nightsBusy("2027-02-01", 22);
    expect(demandBoost(demand, "2027-02-25", busy, win)).toBe(10);
    expect(pricedNight(demand, "2027-02-25", busy, win)).toMatchObject({ base: 10000, price: 11000, demand: true });
    // 21 taken → 7 free = exactly 25%, which is not "fewer than".
    expect(demandBoost(demand, "2027-02-25", nightsBusy("2027-02-01", 21), win)).toBe(0);
  });

  it("does nothing while switched off", () => {
    expect(demandBoost(base, "2027-02-25", nightsBusy("2027-02-01", 27), win)).toBe(0);
  });

  it("only counts nights that can still be booked", () => {
    const lateJan = { today: "2027-01-20", lastNight: "2027-12-10" };
    // 20–31 Jan = 12 bookable nights; 10 taken → 17% free.
    expect(monthFreeShare(nightsBusy("2027-01-20", 10), "2027-01-01", lateJan)).toBeCloseTo(2 / 12);
    expect(demandBoost(demand, "2027-01-31", nightsBusy("2027-01-20", 10), lateJan)).toBe(10);
    // December is only bookable up to the 10th: 8 of 10 taken → 20% free.
    expect(demandBoost(demand, "2027-12-09", nightsBusy("2027-12-01", 8), lateJan)).toBe(10);
    expect(monthFreeShare(none, "2028-01-01", lateJan)).toBeNull();
  });
});

describe("discounts", () => {
  it("gives the last-minute discount up to and including the set day", () => {
    const c = withRules({ lastMinute: { enabled: true, days: 3, percent: 10 } });
    const q = ok(quote(c, none, { checkIn: "2027-01-04", checkOut: "2027-01-05", guests: 8 }, win)); // today + 3
    expect(q.discount).toMatchObject({ kind: "lastMinute", amount: 1000 });
    expect(ok(quote(c, none, { checkIn: "2027-01-05", checkOut: "2027-01-06", guests: 8 }, win)).discount).toBeNull();
  });

  it("gives the long-stay discount from the set number of nights", () => {
    const c = withRules({ longStay: { enabled: true, nights: 4, percent: 10 } });
    expect(ok(quote(c, none, { checkIn: "2027-01-11", checkOut: "2027-01-14", guests: 8 }, win)).discount).toBeNull();
    const q = ok(quote(c, none, { checkIn: "2027-01-11", checkOut: "2027-01-15", guests: 8 }, win)); // Mon–Thu nights
    expect(q.discount).toMatchObject({ kind: "longStay", amount: 4000 });
  });

  it("applies only the single biggest discount", () => {
    const c = {
      ...withRules({ lastMinute: { enabled: true, days: 5, percent: 10 }, longStay: { enabled: true, nights: 2, percent: 15 } }),
      campaigns: [offer({ value: 12 })],
    };
    const input = { checkIn: "2027-01-04", checkOut: "2027-01-06", guests: 8 }; // 2 weekday nights = ₹20,000
    expect(ok(quote(c, none, input, win)).discount).toMatchObject({ kind: "longStay", amount: 3000 });
    const promo = offer({ id: 9, name: "Insta friends", value: 20, code: "INSTA20" });
    const q = ok(quote(c, none, input, win, { promo }));
    expect(q.discount).toMatchObject({ kind: "campaign", amount: 4000, campaignId: 9, code: "INSTA20" });
    expect(q.totalBeforeDiscount).toBe(20000 + 2000);
    expect(q.total).toBe(20000 + 2000 - 4000);
    expect(q.lines.find((l) => l.amount < 0)).toMatchObject({ label: "Insta friends (20%)", detail: "Code INSTA20", amount: -4000 });
    expect(quoteSummary(q)).toContain("Insta friends (20%): −₹4,000");
  });

  it("only takes a percent offer off the nights inside its stay dates", () => {
    const c = { ...base, campaigns: [offer({ value: 20, stayFrom: "2027-01-06" })] };
    const q = ok(quote(c, none, { checkIn: "2027-01-04", checkOut: "2027-01-07", guests: 8 }, win));
    expect(q.discount?.amount).toBe(2000); // only the 6 Jan night
  });

  it("takes a fixed amount off the whole stay, capped at the covered nights", () => {
    const stay = { checkIn: "2027-01-04", checkOut: "2027-01-07", guests: 8 };
    const amount = (k: CampaignRule) => ok(quote({ ...base, campaigns: [k] }, none, stay, win)).discount?.amount;
    expect(amount(offer({ type: "amount", value: 5000 }))).toBe(5000);
    expect(amount(offer({ type: "amount", value: 15000, stayFrom: "2027-01-06" }))).toBe(10000);
    expect(amount(offer({ type: "amount", value: 5000, stayFrom: "2027-02-01" }))).toBeUndefined();
  });

  it("never takes a night below the minimum night price, and never raises a price", () => {
    const lm = { enabled: true, days: 3, percent: 10 };
    const stay = { checkIn: "2027-01-04", checkOut: "2027-01-05", guests: 8 };
    expect(ok(quote(withRules({ lastMinute: lm, minNightPrice: 9500 }), none, stay, win)).discount?.amount).toBe(500);
    const q = ok(quote(withRules({ lastMinute: lm, minNightPrice: 12000 }), none, stay, win));
    expect(q.discount).toBeNull();
    expect(q.total).toBe(10000 + 2000);
  });

  it("works on the price after the high-demand increase", () => {
    const c = withRules({ demand: { enabled: true, freeBelow: 25, percent: 10 }, longStay: { enabled: true, nights: 1, percent: 10 } });
    const busy = nightsBusy("2027-02-01", 22);
    const q = ok(quote(c, busy, { checkIn: "2027-02-24", checkOut: "2027-02-25", guests: 8 }, win));
    expect(q.nightsTotal).toBe(11000);
    expect(q.lines[0].label).toBe("1 × Weekday night · high demand");
    expect(q.discount?.amount).toBe(1100);
  });

  it("has no discount when nothing is set up", () => {
    expect(bestDiscount(base, [pricedNight(base, "2027-01-04", none, win)], "2027-01-04", win)).toBeNull();
  });
});

describe("calendar display price", () => {
  it("shows the best automatic percent offer with the original price", () => {
    const c = { ...base, campaigns: [offer({ value: 20, stayFrom: "2027-01-10", stayUntil: "2027-01-12" })] };
    expect(displayNight(c, "2027-01-11", none, win)).toMatchObject({ full: 10000, price: 8000, deal: "Monsoon offer" });
    expect(displayNight(c, "2027-01-13", none, win)).toMatchObject({ full: 10000, price: 10000, deal: null });
  });

  it("shows last-minute prices only inside the last-minute window, and a promo once applied", () => {
    const c = withRules({ lastMinute: { enabled: true, days: 3, percent: 10 } });
    expect(displayNight(c, "2027-01-02", none, win).price).toBe(13500); // Saturday night ₹15,000 − 10%
    expect(displayNight(c, "2027-01-04", none, win).price).toBe(9000); // today + 3
    expect(displayNight(c, "2027-01-05", none, win).deal).toBeNull();
    expect(displayNight(c, "2027-01-05", none, win, offer({ value: 30, code: "X" })).price).toBe(7000);
  });

  it("ignores fixed-amount offers per night", () => {
    expect(displayNight({ ...base, campaigns: [offer({ type: "amount", value: 3000 })] }, "2027-01-11", none, win).deal).toBeNull();
  });
});

describe("offers", () => {
  it("knows when an offer is live (dates inclusive)", () => {
    const k = { active: true, showFrom: "2027-01-10", showUntil: "2027-01-20" };
    expect(campaignStatus(k, "2027-01-09")).toBe("scheduled");
    expect(campaignStatus(k, "2027-01-10")).toBe("live");
    expect(campaignStatus(k, "2027-01-20")).toBe("live");
    expect(campaignStatus(k, "2027-01-21")).toBe("ended");
    expect(campaignStatus({ ...k, active: false }, "2027-01-15")).toBe("paused");
  });

  it("describes offers in plain words", () => {
    expect(describeCampaign(offer({ value: 15 }))).toBe("15% off");
    expect(describeCampaign(offer({ type: "amount", value: 2000, stayFrom: "2027-07-01", stayUntil: "2027-07-31" }))).toBe("₹2,000 off your stay for stays 1 Jul – 31 Jul");
  });
});

describe("before/after drafts", () => {
  it("builds a draft from the standard prices form, or none while it's incomplete", () => {
    const v = { weekdayPrice: "12000", weekendPrice: "16000", minNights: "2", baseGuests: "10", extraGuestPrice: "", cleaningFee: "1500" };
    expect(draftBase(base, v)).toMatchObject({ weekdayPrice: 12000, extraGuestPrice: 0, cleaningFee: 1500 });
    expect(draftBase(base, { ...v, weekdayPrice: "" })).toBeNull();
    expect(draftBase(base, { ...v, minNights: "1.5" })).toBeNull();
  });

  it("adds or replaces a season", () => {
    const withSeason = { ...base, seasons: [{ id: 3, name: "Peak", start: "2027-05-01", end: "2027-05-31", weekdayPrice: 20000, weekendPrice: 25000, minNights: null }] };
    const d = draftSeason(withSeason, { id: "3", name: "Peak", start: "2027-05-01", end: "2027-05-31", weekdayPrice: "18000", weekendPrice: "25000", minNights: "" });
    expect(d?.seasons).toHaveLength(1);
    expect(d?.seasons[0].weekdayPrice).toBe(18000);
    expect(draftSeason(base, { start: "2027-05-10", end: "2027-05-01", weekdayPrice: "1", weekendPrice: "1" })).toBeNull();
  });

  it("adds special prices for a range of nights", () => {
    const d = draftDates(base, { from: "2027-12-30", to: "2027-12-31", price: "40000", label: "New Year" });
    expect(d?.dates.map((x) => x.date)).toEqual(["2027-12-30", "2027-12-31"]);
    expect(draftDates(base, { from: "2027-12-30", price: "" })).toBeNull();
  });

  it("reads the discount switches", () => {
    const d = draftRules(base, { lastMinuteEnabled: "on", lastMinuteDays: "3", lastMinutePercent: "10", longStayNights: "4", longStayPercent: "10", demandFreeBelow: "25", demandPercent: "10", minNightPrice: "" });
    expect(d?.rules).toMatchObject({ lastMinute: { enabled: true }, longStay: { enabled: false }, minNightPrice: 0 });
    expect(draftRules(base, { lastMinuteDays: "3", lastMinutePercent: "95", longStayNights: "4", longStayPercent: "10", demandFreeBelow: "25", demandPercent: "10" })).toBeNull();
  });

  it("previews an offer as if it were live", () => {
    const v = { name: "Diwali", discountType: "PERCENT", discountValue: "15", promoCode: " diwali15 ", stayFrom: "", stayUntil: "" };
    expect(campaignFromForm(v)).toMatchObject({ code: "DIWALI15", type: "percent", value: 15, stayFrom: null });
    expect(draftCampaign(base, v)?.campaigns).toHaveLength(1);
    expect(campaignFromForm({ ...v, discountValue: "95" })).toBeNull();
    expect(campaignFromForm({ ...v, discountType: "AMOUNT", discountValue: "5000" })?.type).toBe("amount");
  });
});
