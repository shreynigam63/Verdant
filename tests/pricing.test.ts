import { describe, expect, it } from "vitest";
import { addDays, addMonths, dayOfWeek, isISODate, isWeekendNight, nightsOf, todayIST } from "@/lib/pricing/dates";
import { bookingWindow, busyNights, minNightsFor, nightRate, quote, seasonClash, type PricingConfig } from "@/lib/pricing/engine";
import { compactINR, formatINR } from "@/lib/pricing/format";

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

describe("dates", () => {
  it("knows weekdays and Fri/Sat weekend nights", () => {
    expect(dayOfWeek("2027-01-01")).toBe(5); // Friday
    expect(isWeekendNight("2027-01-01")).toBe(true);
    expect(isWeekendNight("2027-01-02")).toBe(true); // Saturday
    expect(isWeekendNight("2027-01-03")).toBe(false); // Sunday night is a weekday night
  });
  it("does calendar maths without time-zone drift", () => {
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(nightsOf("2027-01-01", "2027-01-04")).toEqual(["2027-01-01", "2027-01-02", "2027-01-03"]);
    expect(isISODate("2027-02-30")).toBe(false);
    expect(isISODate("2027-02-28")).toBe(true);
  });
  it("uses the Indian date for 'today'", () => {
    // 20:00 UTC on 31 Dec is already 1 Jan in India (UTC+5:30)
    expect(todayIST(new Date("2026-12-31T20:00:00Z"))).toBe("2027-01-01");
  });
  it("sets a 12-month booking window", () => {
    expect(bookingWindow("2027-01-15", 12)).toEqual({ today: "2027-01-15", lastNight: "2028-01-14" });
  });
});

describe("night prices", () => {
  const cfg: PricingConfig = {
    ...base,
    seasons: [{ name: "Monsoon", start: "2027-07-01", end: "2027-09-30", weekdayPrice: 8000, weekendPrice: 12000, minNights: 2 }],
    dates: [{ date: "2027-12-31", price: 40000, minNights: 3, label: "New Year's Eve" }],
  };
  it("uses weekday and weekend prices", () => {
    expect(nightRate(cfg, "2027-01-04")).toMatchObject({ price: 10000, kind: "weekday" });
    expect(nightRate(cfg, "2027-01-08")).toMatchObject({ price: 15000, kind: "weekend" });
  });
  it("season beats base, special date beats everything", () => {
    expect(nightRate(cfg, "2027-07-05")).toMatchObject({ price: 8000, kind: "season", label: "Monsoon weekday night" });
    expect(nightRate(cfg, "2027-07-02")).toMatchObject({ price: 12000, kind: "season" });
    expect(nightRate(cfg, "2027-12-31")).toMatchObject({ price: 40000, kind: "special", label: "New Year's Eve" });
  });
  it("minimum stay comes from the check-in night", () => {
    expect(minNightsFor(cfg, "2027-01-04")).toBe(1);
    expect(minNightsFor(cfg, "2027-07-05")).toBe(2);
    expect(minNightsFor(cfg, "2027-12-31")).toBe(3);
  });
  it("rejects overlapping seasons", () => {
    expect(seasonClash(cfg.seasons, { start: "2027-09-30", end: "2027-10-10" })?.name).toBe("Monsoon");
    expect(seasonClash(cfg.seasons, { start: "2027-10-01", end: "2027-10-10" })).toBeUndefined();
  });
});

describe("quote", () => {
  it("adds nights, extra guests and cleaning; deposit is separate", () => {
    // Thu, Fri, Sat nights = 10k + 15k + 15k
    const q = quote(base, none, { checkIn: "2027-01-07", checkOut: "2027-01-10", guests: 10 }, win);
    expect(q.ok).toBe(true);
    if (!q.ok) return;
    expect(q.nights).toBe(3);
    expect(q.nightsTotal).toBe(40000);
    expect(q.extraGuests).toBe(2);
    expect(q.extraGuestTotal).toBe(2 * 1000 * 3);
    expect(q.total).toBe(40000 + 6000 + 2000);
    expect(q.securityDeposit).toBe(5000);
    expect(q.lines.map((l) => l.label)).toEqual(["1 × Weekday night", "2 × Weekend night", "Extra guests (above 8)", "Cleaning fee"]);
  });
  it("no extra charge up to the included guests", () => {
    const q = quote(base, none, { checkIn: "2027-01-04", checkOut: "2027-01-05", guests: 8 }, win);
    expect(q.ok && q.extraGuestTotal).toBe(0);
  });
  it("refuses booked nights but allows checking out on a booked day", () => {
    const busy = busyNights([{ start: "2027-01-10", end: "2027-01-12" }]);
    expect(busy.has("2027-01-12")).toBe(false); // check-out day is free
    expect(quote(base, busy, { checkIn: "2027-01-08", checkOut: "2027-01-10", guests: 4 }, win).ok).toBe(true);
    expect(quote(base, busy, { checkIn: "2027-01-12", checkOut: "2027-01-13", guests: 4 }, win).ok).toBe(true);
    const bad = quote(base, busy, { checkIn: "2027-01-09", checkOut: "2027-01-11", guests: 4 }, win);
    expect(bad).toMatchObject({ ok: false, field: "dates" });
  });
  it("checks dates, minimum stay, window and guests", () => {
    const q = (checkIn: string, checkOut: string, guests: number = 4, cfg: PricingConfig = base) => quote(cfg, none, { checkIn, checkOut, guests }, win);
    expect(q("2026-12-31", "2027-01-02")).toMatchObject({ ok: false, error: "Check-in can't be in the past." });
    expect(q("2027-01-05", "2027-01-05")).toMatchObject({ ok: false });
    expect(q("2027-12-31", "2028-01-01").ok).toBe(true);
    expect(q("2027-12-31", "2028-01-02")).toMatchObject({ ok: false });
    expect(q("2027-01-04", "2027-01-05", 1, { ...base, minNights: 2 })).toMatchObject({ ok: false, error: "The minimum stay for these dates is 2 nights." });
    expect(q("2027-01-04", "2027-01-05", 13)).toMatchObject({ ok: false, field: "guests" });
    expect(q("2027-01-04", "2027-02-10")).toMatchObject({ ok: false });
    expect(q("2027-01-04", "2027-01-05", 4, { ...base, weekdayPrice: 0 })).toMatchObject({ ok: false });
  });
});

describe("money", () => {
  it("formats rupees the Indian way", () => {
    expect(formatINR(125000)).toBe("₹1,25,000");
    expect(compactINR(9500)).toBe("₹9.5k");
    expect(compactINR(12000)).toBe("₹12k");
    expect(compactINR(120000)).toBe("₹1.2L");
  });
});
