// The private calendar link the owner pastes into Airbnb ("Import calendar").
// Airbnb reads it every few hours to block the dates booked directly with the villa.
import { timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { db } from "@/lib/db";
import { getBookingSettings } from "@/lib/booking";
import { buildIcs } from "@/lib/calendar/ical";
import { exportFrom, syncAirbnbIfStale } from "@/lib/calendar/airbnb-sync";
import { toISO } from "@/lib/pricing/dates";

function sameToken(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const token = file.replace(/\.ics$/i, "");
  const settings = await getBookingSettings();
  if (!sameToken(token, settings.icalExportToken)) return new Response("Not found", { status: 404 });

  // Only dates booked or blocked here: never send Airbnb's own bookings back to Airbnb.
  const blocks = await db.calendarBlock.findMany({ where: { source: "DIRECT", endDate: { gte: exportFrom() } }, orderBy: { startDate: "asc" } });
  const ics = buildIcs(
    blocks.map((b) => ({ uid: `block-${b.id}@verdant-villa`, start: toISO(b.startDate), end: toISO(b.endDate), summary: "Verdant Villa – not available" })),
    "Verdant Villa bookings",
  );

  // Airbnb checking our calendar is a good moment to refresh our copy of theirs.
  after(() => syncAirbnbIfStale(30));

  return new Response(ics, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}
