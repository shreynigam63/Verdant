// Calendar date helpers. Dates are plain "YYYY-MM-DD" strings (Indian calendar days),
// so they never shift because of time zones. Safe to use in the browser too.

export type ISODate = string;

const DAY_MS = 86_400_000;

export function fromISO(d: ISODate): Date {
  return new Date(`${d}T00:00:00Z`);
}

export function toISO(d: Date): ISODate {
  return d.toISOString().slice(0, 10);
}

export function isISODate(s: unknown): s is ISODate {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = fromISO(s);
  return !Number.isNaN(d.getTime()) && toISO(d) === s;
}

export function addDays(d: ISODate, n: number): ISODate {
  return toISO(new Date(fromISO(d).getTime() + n * DAY_MS));
}

/** Whole days from a to b (b − a). */
export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / DAY_MS);
}

/** Adds calendar months, keeping the day where possible (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(d: ISODate, n: number): ISODate {
  const [y, m, day] = d.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + n, 1));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(day, lastDay));
  return toISO(first);
}

/** 0 = Sunday … 6 = Saturday */
export function dayOfWeek(d: ISODate): number {
  return fromISO(d).getUTCDay();
}

/** Friday and Saturday nights are weekend nights. */
export function isWeekendNight(d: ISODate): boolean {
  const w = dayOfWeek(d);
  return w === 5 || w === 6;
}

/** The nights of a stay: check-in day up to (not including) the check-out day. */
export function nightsOf(checkIn: ISODate, checkOut: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let d = checkIn; d < checkOut; d = addDays(d, 1)) out.push(d);
  return out;
}

/** Today's date in India. */
export function todayIST(now: Date = new Date()): ISODate {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function monthStart(d: ISODate): ISODate {
  return `${d.slice(0, 7)}-01`;
}

/** e.g. "Fri, 10 Jan 2027" */
export function formatDay(d: ISODate, opts: { weekday?: boolean; year?: boolean } = { weekday: true, year: true }): string {
  return fromISO(d).toLocaleDateString("en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    ...(opts.weekday ? { weekday: "short" } : {}),
    ...(opts.year ? { year: "numeric" } : {}),
  });
}

export function formatMonth(d: ISODate): string {
  return fromISO(d).toLocaleDateString("en-IN", { timeZone: "UTC", month: "long", year: "numeric" });
}

/** The days of a month laid out in weeks starting on Monday (null = empty cell). */
export function monthCells(month: ISODate): (ISODate | null)[] {
  const first = monthStart(month);
  const lead = (dayOfWeek(first) + 6) % 7; // Monday = 0
  const cells: (ISODate | null)[] = Array.from({ length: lead }, () => null);
  for (let d = first; d.slice(0, 7) === first.slice(0, 7); d = addDays(d, 1)) cells.push(d);
  while (cells.length % 7) cells.push(null);
  return cells;
}

export const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
