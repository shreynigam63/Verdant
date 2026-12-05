// Reads and writes iCal (.ics) calendars, the format Airbnb uses to share booked dates.
import { addDays, isISODate, type ISODate } from "@/lib/pricing/dates";

export type IcsEvent = { uid: string; start: ISODate; end: ISODate; summary: string; description: string };

function icsDate(value: string): ISODate | null {
  const m = /^(\d{4})(\d{2})(\d{2})/.exec(value.trim());
  if (!m) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}`;
  return isISODate(iso) ? iso : null;
}

function unescapeText(v: string): string {
  return v.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1").trim();
}

/** Parses the all-day events of an .ics file. Cancelled and undated events are skipped. */
export function parseIcs(text: string): IcsEvent[] {
  const lines = text.replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
  const events: IcsEvent[] = [];
  let cur: Record<string, string> | null = null;
  for (const line of lines) {
    if (/^BEGIN:VEVENT$/i.test(line.trim())) {
      cur = {};
      continue;
    }
    if (/^END:VEVENT$/i.test(line.trim())) {
      if (cur && cur.STATUS?.toUpperCase() !== "CANCELLED") {
        const start = cur.DTSTART ? icsDate(cur.DTSTART) : null;
        let end = cur.DTEND ? icsDate(cur.DTEND) : null;
        if (start) {
          if (!end || end <= start) end = addDays(start, 1);
          events.push({
            uid: cur.UID?.trim() || `${start}_${end}_${cur.SUMMARY ?? ""}`,
            start,
            end,
            summary: unescapeText(cur.SUMMARY ?? ""),
            description: unescapeText(cur.DESCRIPTION ?? ""),
          });
        }
      }
      cur = null;
      continue;
    }
    if (!cur) continue;
    const m = /^([A-Za-z0-9-]+)(?:;[^:]*)?:(.*)$/.exec(line);
    if (m) cur[m[1].toUpperCase()] ??= m[2];
  }
  return events;
}

function escapeText(v: string): string {
  return v.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Long lines must be folded at 75 characters. */
function fold(line: string): string {
  const parts: string[] = [];
  for (let i = 0; i < line.length; i += 73) parts.push(line.slice(i, i + 73));
  return parts.join("\r\n ");
}

const compact = (d: ISODate) => d.replace(/-/g, "");

/** Builds an .ics calendar of all-day events (end = check-out day). */
export function buildIcs(events: { uid: string; start: ISODate; end: ISODate; summary: string }[], calendarName: string, now: Date = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Verdant Villa//Booking calendar//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${escapeText(calendarName)}`];
  for (const e of events) {
    out.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(e.start)}`,
      `DTEND;VALUE=DATE:${compact(e.end)}`,
      `SUMMARY:${escapeText(e.summary)}`,
      "TRANSP:OPAQUE",
      "END:VEVENT",
    );
  }
  out.push("END:VCALENDAR");
  return out.map(fold).join("\r\n") + "\r\n";
}
