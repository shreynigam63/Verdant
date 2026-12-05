import Link from "next/link";
import { db } from "@/lib/db";
import { PageTitle } from "@/components/admin/PageTitle";
import { BookingActions } from "@/components/admin/BookingActions";
import { formatDay, fromISO, todayIST, toISO } from "@/lib/pricing/dates";
import { formatINR, formatSignedINR } from "@/lib/pricing/format";
import type { Quote } from "@/lib/pricing/engine";
import { whatsappLink } from "@/lib/whatsapp-link";

export const metadata = { title: "Booking requests" };

const FILTERS = [
  { key: "open", label: "New & upcoming" },
  { key: "NEW", label: "New" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "closed", label: "Declined & cancelled" },
  { key: "all", label: "All" },
] as const;

const STATUS_STYLE = {
  NEW: "bg-wood-500 text-white",
  CONFIRMED: "bg-leaf-500 text-white",
  DECLINED: "bg-cream-200 text-pebble-600",
  CANCELLED: "bg-cream-200 text-pebble-600",
} as const;

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { show = "open" } = await searchParams;
  const where =
    show === "NEW"
      ? { status: "NEW" as const }
      : show === "CONFIRMED"
        ? { status: "CONFIRMED" as const }
        : show === "closed"
          ? { status: { in: ["DECLINED" as const, "CANCELLED" as const] } }
          : show === "all"
            ? {}
            : { OR: [{ status: "NEW" as const }, { status: "CONFIRMED" as const, checkOut: { gte: fromISO(todayIST()) } }] };
  const requests = await db.bookingRequest.findMany({
    where,
    // New requests first (newest on top), then confirmed stays by arrival date.
    orderBy: show === "CONFIRMED" ? [{ checkIn: "asc" }] : [{ status: "asc" }, { createdAt: "desc" }],
    take: 200,
  });

  return (
    <>
      <PageTitle title="Booking requests">
        Requests from the Availability page, with the price the guest saw. Confirming one blocks the dates on your calendar, and Airbnb blocks them too at its next check.
      </PageTitle>

      <div className="mb-5 flex gap-2 overflow-x-auto">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/admin/bookings?show=${f.key}`}
            className={`rounded-full px-4 py-1.5 text-sm whitespace-nowrap ${show === f.key ? "bg-forest-800 text-cream-50" : "bg-white text-forest-800 hover:bg-cream-200"}`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {requests.length === 0 ? (
        <p className="card p-8 text-center text-sm text-pebble-600">No booking requests here.</p>
      ) : (
        <ul className="space-y-4">
          {requests.map((r) => {
            const q = r.quote as unknown as Quote;
            const checkIn = toISO(r.checkIn);
            const checkOut = toISO(r.checkOut);
            const first = r.name.split(" ")[0];
            const digits = r.phone.replace(/\D/g, "");
            const wa = digits.length === 10 ? `91${digits}` : digits;
            const dates = `${formatDay(checkIn)} to ${formatDay(checkOut)}`;
            const waText =
              r.status === "CONFIRMED"
                ? `Hi ${first}, your stay at Verdant Villa is confirmed for ${dates} (${r.guests} guests). Total: ${formatINR(r.total)}${r.discount ? ` (including your ${formatINR(r.discount)} discount)` : ""}. We look forward to hosting you!`
                : `Hi ${first}, thank you for your booking request at Verdant Villa for ${dates} (${r.guests} guests). The total is ${formatINR(r.total)}${r.discount ? ` (including your ${formatINR(r.discount)} discount)` : ""}.`;
            return (
              <li key={r.id} className={`card p-5 ${r.status === "NEW" ? "ring-2 ring-wood-500/60" : ""}`}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-serif text-2xl text-forest-900">{r.name}</p>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${STATUS_STYLE[r.status]}`}>{r.status}</span>
                    </div>
                    <p className="mt-1 font-medium text-forest-900">
                      {formatDay(checkIn)} → {formatDay(checkOut)} · {q.nights} night{q.nights === 1 ? "" : "s"} · {r.guests} guests
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-2 text-lg font-semibold text-forest-900">
                      {formatINR(r.total)}
                      {r.discount > 0 && <span className="text-sm font-normal text-leaf-700">incl. {formatINR(r.discount)} discount</span>}
                      {r.promoCode && <span className="rounded-md border border-dashed border-forest-700 px-2 py-0.5 font-mono text-xs font-semibold">Code {r.promoCode}</span>}
                    </p>
                    <p className="mt-1 text-xs text-pebble-600">
                      Request #{r.id} · received {r.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}
                    </p>
                  </div>
                  <BookingActions id={r.id} status={r.status} />
                </div>

                <details className="mt-3 rounded-xl bg-cream-50 p-3 text-sm">
                  <summary className="cursor-pointer text-forest-800">Price breakdown</summary>
                  <ul className="mt-2 space-y-1">
                    {q.lines?.map((l) => (
                      <li key={l.label} className="flex justify-between gap-4">
                        <span>
                          {l.label} <span className="text-pebble-600">({l.detail})</span>
                        </span>
                        <span className={l.amount < 0 ? "text-leaf-700" : ""}>{formatSignedINR(l.amount)}</span>
                      </li>
                    ))}
                    {q.securityDeposit > 0 && <li className="text-pebble-600">Plus refundable deposit {formatINR(q.securityDeposit)}</li>}
                  </ul>
                </details>

                {r.message && <p className="mt-3 rounded-xl bg-cream-50 p-3 text-sm whitespace-pre-line text-forest-800">{r.message}</p>}

                <div className="mt-4 flex flex-wrap gap-2 text-sm">
                  <a href={whatsappLink(wa, waText)} target="_blank" rel="noopener" className="btn-whatsapp !px-4 !py-2">
                    WhatsApp {r.phone}
                  </a>
                  <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="btn-outline !px-4 !py-2">Call</a>
                  {r.email && <a href={`mailto:${r.email}`} className="btn-outline !px-4 !py-2">Email</a>}
                </div>
                {r.notifyError && (
                  <p className="mt-3 text-xs text-pebble-600">
                    Alerts: WhatsApp {r.whatsappSent ? "✓" : "✗"} · Email {r.emailSent ? "✓" : "✗"} ({r.notifyError})
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
