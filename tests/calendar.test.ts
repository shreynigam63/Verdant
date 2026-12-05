import { describe, expect, it } from "vitest";
import { buildIcs, parseIcs } from "@/lib/calendar/ical";
import { isAirbnbCalendarUrl, mapAirbnbEvents } from "@/lib/calendar/airbnb-map";

// Shaped like a real Airbnb export (CRLF line endings, folded long lines).
const AIRBNB = [
  "BEGIN:VCALENDAR",
  "PRODID;X-RICAL-TZSOURCE=TZINFO:-//Airbnb Inc//Hosting Calendar 1.0.0//EN",
  "CALSCALE:GREGORIAN",
  "VERSION:2.0",
  "BEGIN:VEVENT",
  "DTEND;VALUE=DATE:20270113",
  "DTSTART;VALUE=DATE:20270110",
  "UID:1418fb94e984-abc@airbnb.com",
  "DESCRIPTION:Reservation URL: https://www.airbnb.com/hosting/reservations/d",
  " etails/HMABC12345\\nPhone Number (Last 4 Digits): 4321",
  "SUMMARY:Reserved",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTEND;VALUE=DATE:20270122",
  "DTSTART;VALUE=DATE:20270120",
  "UID:7f22-blocked@airbnb.com",
  "SUMMARY:Airbnb (Not available)",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTEND;VALUE=DATE:20261202",
  "DTSTART;VALUE=DATE:20261130",
  "UID:old@airbnb.com",
  "SUMMARY:Reserved",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20270201",
  "DTEND;VALUE=DATE:20270203",
  "UID:echo@airbnb.com",
  "SUMMARY:Airbnb (Not available)",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20270301",
  "DTEND;VALUE=DATE:20270302",
  "UID:gone@airbnb.com",
  "STATUS:CANCELLED",
  "SUMMARY:Reserved",
  "END:VEVENT",
  "END:VCALENDAR",
  "",
].join("\r\n");

describe("iCal", () => {
  it("reads Airbnb events, unfolding long lines and skipping cancelled ones", () => {
    const ev = parseIcs(AIRBNB);
    expect(ev).toHaveLength(4);
    expect(ev[0]).toMatchObject({ uid: "1418fb94e984-abc@airbnb.com", start: "2027-01-10", end: "2027-01-13", summary: "Reserved" });
    expect(ev[0].description).toContain("details/HMABC12345");
  });

  it("handles date-time values and a missing end", () => {
    const ev = parseIcs("BEGIN:VCALENDAR\nBEGIN:VEVENT\nDTSTART;TZID=Asia/Kolkata:20270405T140000\nSUMMARY:x\nEND:VEVENT\nEND:VCALENDAR");
    expect(ev[0]).toMatchObject({ start: "2027-04-05", end: "2027-04-06" });
  });

  it("writes a calendar Airbnb can read back", () => {
    const ics = buildIcs([{ uid: "block-1@verdant-villa", start: "2027-02-01", end: "2027-02-03", summary: "Verdant Villa – not available" }], "Verdant Villa bookings", new Date("2027-01-01T10:00:00Z"));
    expect(ics).toContain("DTSTART;VALUE=DATE:20270201\r\n");
    expect(ics).toContain("DTEND;VALUE=DATE:20270203\r\n");
    expect(ics).toContain("DTSTAMP:20270101T100000Z");
    expect(ics.split("\r\n").every((l) => l.length <= 75)).toBe(true);
    expect(parseIcs(ics)[0]).toMatchObject({ uid: "block-1@verdant-villa", start: "2027-02-01", end: "2027-02-03" });
  });
});

describe("Airbnb import", () => {
  it("keeps future bookings and blocks, skips past ones and echoes of our own dates", () => {
    const rows = mapAirbnbEvents(parseIcs(AIRBNB), { today: "2027-01-01", direct: [{ start: "2027-02-01", end: "2027-02-03" }] });
    expect(rows).toEqual([
      { externalUid: "1418fb94e984-abc@airbnb.com", kind: "BOOKED", start: "2027-01-10", end: "2027-01-13", note: "Airbnb reservation HMABC12345" },
      { externalUid: "7f22-blocked@airbnb.com", kind: "BLOCKED", start: "2027-01-20", end: "2027-01-22", note: "Blocked on Airbnb" },
    ]);
  });

  it("only accepts Airbnb calendar links", () => {
    expect(isAirbnbCalendarUrl("https://www.airbnb.co.in/calendar/ical/123456.ics?s=abc")).toBe(true);
    expect(isAirbnbCalendarUrl("https://www.airbnb.com/calendar/ical/123456.ics?s=abc")).toBe(true);
    expect(isAirbnbCalendarUrl("http://www.airbnb.com/calendar/ical/1.ics")).toBe(false);
    expect(isAirbnbCalendarUrl("https://airbnb.com.evil.example/calendar.ics")).toBe(false);
    expect(isAirbnbCalendarUrl("https://localhost/x.ics")).toBe(false);
    expect(isAirbnbCalendarUrl("not a link")).toBe(false);
  });
});
