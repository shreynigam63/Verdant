import Link from "next/link";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/env";
import { getBookingSettings } from "@/lib/booking";
import { syncAirbnbIfStale } from "@/lib/calendar/airbnb-sync";
import { PageTitle } from "@/components/admin/PageTitle";
import { AdminCalendar, type AdminBlock } from "@/components/admin/AdminCalendar";
import { AirbnbPanel } from "@/components/admin/AirbnbPanel";
import { DeleteBlockButton } from "@/components/admin/DeleteBlockButton";
import { addDays, diffDays, formatDay, fromISO, todayIST, toISO } from "@/lib/pricing/dates";

export const metadata = { title: "Calendar" };

export default async function CalendarPage() {
  // Opening the calendar refreshes Airbnb dates if they're more than 5 minutes old.
  await syncAirbnbIfStale(5);
  const today = todayIST();
  const [settings, rows, newRequests] = await Promise.all([
    getBookingSettings(),
    db.calendarBlock.findMany({ where: { endDate: { gte: fromISO(addDays(today, -62)) } }, orderBy: { startDate: "asc" } }),
    db.bookingRequest.count({ where: { status: "NEW" } }),
  ]);
  const blocks: AdminBlock[] = rows.map((b) => ({ id: b.id, source: b.source, kind: b.kind, start: toISO(b.startDate), end: toISO(b.endDate), guestName: b.guestName, note: b.note }));
  const upcoming = rows.filter((b) => toISO(b.endDate) > today);

  // Two stays on the same night: possible if Airbnb takes a booking before it has seen ours.
  const clashes: [AdminBlock, AdminBlock][] = [];
  const future = blocks.filter((b) => b.end > today);
  for (let i = 0; i < future.length; i++)
    for (let j = i + 1; j < future.length; j++) if (future[i].start < future[j].end && future[j].start < future[i].end) clashes.push([future[i], future[j]]);

  const label = (b: AdminBlock) => (b.source === "AIRBNB" ? (b.kind === "BOOKED" ? "Airbnb booking" : "Airbnb block") : b.kind === "BOOKED" ? `Booking${b.guestName ? ` (${b.guestName})` : ""}` : "Blocked dates");
  const lastOk = settings.airbnbSyncOkAt?.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) ?? null;

  return (
    <>
      <PageTitle title="Calendar">Your bookings and blocked dates. Airbnb bookings appear automatically once the Airbnb link is saved below.</PageTitle>

      {clashes.length > 0 && (
        <div className="mb-6 rounded-2xl border-2 border-wood-500 bg-wood-300/20 p-4 text-sm text-wood-700">
          <p className="font-semibold">⚠ Double booking</p>
          {clashes.map(([a, b]) => (
            <p key={`${a.id}-${b.id}`} className="mt-1">
              {label(a)} {formatDay(a.start, { year: false })}–{formatDay(a.end, { year: false })} overlaps {label(b)} {formatDay(b.start, { year: false })}–{formatDay(b.end, { year: false })}. Please contact one of the guests or block the dates on Airbnb.
            </p>
          ))}
        </div>
      )}
      {newRequests > 0 && (
        <Link href="/admin/bookings" className="mb-6 block rounded-2xl bg-wood-500 p-4 text-sm font-semibold text-white">
          You have {newRequests} new booking request{newRequests === 1 ? "" : "s"} waiting →
        </Link>
      )}

      <AdminCalendar blocks={blocks} today={today} />

      <section className="card mt-6 p-5 sm:p-6">
        <h2 className="text-2xl text-forest-900">Coming up</h2>
        {upcoming.length === 0 ? (
          <p className="mt-3 text-sm text-pebble-600">Nothing booked or blocked yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-cream-200">
            {upcoming.map((b) => {
              const start = toISO(b.startDate);
              const end = toISO(b.endDate);
              const n = diffDays(start, end);
              return (
                <li key={b.id} className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium text-forest-900">
                      {formatDay(start)} → {formatDay(end)} <span className="text-pebble-600">· {n} night{n === 1 ? "" : "s"}</span>
                    </p>
                    <p className="text-pebble-600">
                      {label({ ...b, start, end } as AdminBlock)}
                      {b.note ? ` · ${b.note}` : ""}
                    </p>
                  </div>
                  {b.source === "DIRECT" ? <DeleteBlockButton id={b.id} linked={!!b.bookingRequestId} /> : <span className="text-xs text-pebble-600">Change on Airbnb</span>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="mt-6">
        <AirbnbPanel
          url={settings.airbnbIcalUrl}
          exportUrl={`${siteUrl()}/api/calendar/${settings.icalExportToken}.ics`}
          lastOk={lastOk}
          error={settings.airbnbSyncError}
          count={settings.airbnbEventCount}
        />
      </div>
    </>
  );
}
