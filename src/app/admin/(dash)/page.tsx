import Link from "next/link";
import { db } from "@/lib/db";
import { integrationStatus } from "@/lib/env";
import { formatDateIN } from "@/lib/whatsapp-link";
import { PageTitle } from "@/components/admin/PageTitle";
import { TestNotifyButton } from "@/components/admin/TestNotifyButton";
import { getBookingSettings } from "@/lib/booking";
import { pricesReady } from "@/lib/pricing/engine";
import { fromISO, todayIST } from "@/lib/pricing/dates";

export const metadata = { title: "Overview" };

export default async function Overview() {
  const today = fromISO(todayIST());
  const [photos, newEnq, newRequests, upcomingStays, recent, booking, liveOffers] = await Promise.all([
    db.mediaItem.count({ where: { kind: "IMAGE" } }),
    db.enquiry.count({ where: { status: "NEW" } }),
    db.bookingRequest.count({ where: { status: "NEW" } }),
    db.calendarBlock.count({ where: { kind: "BOOKED", endDate: { gt: today } } }),
    db.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    getBookingSettings(),
    db.campaign.count({ where: { active: true, showFrom: { lte: today }, showUntil: { gte: today } } }),
  ]);
  const st = integrationStatus();

  const checklist = [
    { ok: st.siteUrl, label: "Website address (SITE_URL) set" },
    { ok: st.cloudinary, label: "Photo storage (Cloudinary) connected" },
    { ok: st.whatsapp, label: "WhatsApp alerts (CallMeBot) set up" },
    { ok: st.email, label: "Email alerts (Resend) set up" },
    { ok: photos > 0, label: "At least one photo uploaded" },
    { ok: pricesReady(booking), label: "Prices set (Availability page is live)", href: "/admin/pricing" },
    { ok: !!booking.airbnbIcalUrl && !booking.airbnbSyncError, label: "Airbnb calendar connected", href: "/admin/calendar" },
  ];

  return (
    <>
      <PageTitle title="Welcome back">Here&apos;s what&apos;s happening at Verdant Villa.</PageTitle>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        <Stat label="New booking requests" value={newRequests} href="/admin/bookings" highlight={newRequests > 0} />
        <Stat label="New enquiries" value={newEnq} href="/admin/enquiries" highlight={newEnq > 0} />
        <Stat label="Upcoming stays" value={upcomingStays} href="/admin/calendar" />
        <Stat label="Live offers" value={liveOffers} href="/admin/offers" />
        <Stat label="Photos" value={photos} href="/admin/media" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-2xl text-forest-900">Setup checklist</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {checklist.map((c) => (
              <li key={c.label} className="flex items-center gap-3">
                <span className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${c.ok ? "bg-leaf-500 text-white" : "bg-cream-200 text-pebble-600"}`}>
                  {c.ok ? "✓" : "–"}
                </span>
                {"href" in c && c.href && !c.ok ? (
                  <Link href={c.href} className="text-pebble-600 underline hover:text-forest-900">{c.label}</Link>
                ) : (
                  <span className={c.ok ? "text-forest-900" : "text-pebble-600"}>{c.label}</span>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-pebble-600">Anything unticked? Follow SETUP_GUIDE.md to add the setting in Render.</p>
          <div className="mt-5 border-t border-cream-200 pt-5">
            <TestNotifyButton />
          </div>
        </section>

        <section className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl text-forest-900">Latest enquiries</h2>
            <Link href="/admin/enquiries" className="text-sm text-leaf-600 hover:underline">See all</Link>
          </div>
          {recent.length === 0 ? (
            <p className="mt-4 text-sm text-pebble-600">No enquiries yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-cream-200">
              {recent.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-forest-900">{e.name}</p>
                    <p className="text-pebble-600">
                      {e.checkIn ? `${formatDateIN(e.checkIn)} → ${formatDateIN(e.checkOut)}` : "No dates"} · {e.guests ?? "?"} guests
                    </p>
                  </div>
                  {e.status === "NEW" && <span className="rounded-full bg-wood-500 px-2.5 py-0.5 text-xs font-bold text-white">NEW</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

function Stat({ label, value, href, highlight }: { label: string; value: number; href: string; highlight?: boolean }) {
  return (
    <Link href={href} className={`card block p-5 transition hover:-translate-y-0.5 ${highlight ? "ring-2 ring-wood-500" : ""}`}>
      <p className="text-sm text-pebble-600">{label}</p>
      <p className="mt-1 font-serif text-4xl text-forest-900">{value}</p>
    </Link>
  );
}
