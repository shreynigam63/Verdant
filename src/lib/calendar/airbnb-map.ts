// Turns Airbnb's calendar events into blocked nights for our calendar.
import type { IcsEvent } from "./ical";
import type { ISODate } from "@/lib/pricing/dates";

export type AirbnbRow = { externalUid: string; kind: "BOOKED" | "BLOCKED"; start: ISODate; end: ISODate; note: string };

/** Only links to Airbnb's own servers are accepted, e.g. https://www.airbnb.co.in/calendar/ical/123.ics?s=… */
export function isAirbnbCalendarUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:" && /(^|\.)airbnb\.[a-z]{2,3}(\.[a-z]{2})?$/i.test(u.hostname) && u.pathname.length > 1;
  } catch {
    return false;
  }
}

export function mapAirbnbEvents(events: IcsEvent[], opts: { today: ISODate; direct: { start: ISODate; end: ISODate }[] }): AirbnbRow[] {
  const seen = new Set<string>();
  const rows: AirbnbRow[] = [];
  for (const e of events) {
    if (e.end <= opts.today) continue; // already over
    const blocked = /not available|blocked/i.test(e.summary);
    // Airbnb repeats the dates it imported from OUR calendar as "Not available".
    // Skip those echoes so the owner doesn't see every direct booking twice.
    if (blocked && opts.direct.some((d) => d.start === e.start && d.end === e.end)) continue;
    const uid = e.uid.slice(0, 300);
    if (seen.has(uid)) continue;
    seen.add(uid);
    const code = /details\/([A-Z0-9]{6,})/i.exec(e.description)?.[1];
    rows.push({
      externalUid: uid,
      kind: blocked ? "BLOCKED" : "BOOKED",
      start: e.start,
      end: e.end,
      note: blocked ? "Blocked on Airbnb" : code ? `Airbnb reservation ${code}` : "Airbnb reservation",
    });
  }
  return rows;
}
