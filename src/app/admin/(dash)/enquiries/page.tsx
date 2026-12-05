import Link from "next/link";
import { db } from "@/lib/db";
import { formatDateIN, whatsappLink } from "@/lib/whatsapp-link";
import { nightsBetween } from "@/lib/notify/message";
import { PageTitle } from "@/components/admin/PageTitle";
import { EnquiryActions } from "@/components/admin/EnquiryActions";

export const metadata = { title: "Enquiries" };

const FILTERS = [
  { key: "open", label: "New & replied" },
  { key: "NEW", label: "New" },
  { key: "ARCHIVED", label: "Archived" },
  { key: "all", label: "All" },
] as const;

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { show = "open" } = await searchParams;
  const where =
    show === "NEW" ? { status: "NEW" as const } : show === "ARCHIVED" ? { status: "ARCHIVED" as const } : show === "all" ? {} : { status: { in: ["NEW" as const, "REPLIED" as const] } };
  const enquiries = await db.enquiry.findMany({ where, orderBy: { createdAt: "desc" }, take: 200 });

  return (
    <>
      <PageTitle title="Enquiries">Every message from the website is saved here, even if a WhatsApp or email alert fails.</PageTitle>

      <div className="mb-5 flex gap-2 overflow-x-auto">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/admin/enquiries?show=${f.key}`}
            className={`rounded-full px-4 py-1.5 text-sm whitespace-nowrap ${show === f.key ? "bg-forest-800 text-cream-50" : "bg-white text-forest-800 hover:bg-cream-200"}`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {enquiries.length === 0 ? (
        <p className="card p-8 text-center text-sm text-pebble-600">No enquiries here.</p>
      ) : (
        <ul className="space-y-4">
          {enquiries.map((e) => {
            const digits = e.phone.replace(/\D/g, "");
            const wa = digits.length === 10 ? `91${digits}` : digits;
            const dates =
              e.checkIn && e.checkOut
                ? `${formatDateIN(e.checkIn)} → ${formatDateIN(e.checkOut)} (${nightsBetween(e.checkIn, e.checkOut)} nights)`
                : e.checkIn
                  ? `From ${formatDateIN(e.checkIn)}`
                  : "No dates given";
            return (
              <li key={e.id} className={`card p-5 ${e.status === "NEW" ? "ring-2 ring-wood-500/60" : ""}`}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-serif text-2xl text-forest-900">{e.name}</p>
                      {e.status === "NEW" && <span className="rounded-full bg-wood-500 px-2 py-0.5 text-xs font-bold text-white">NEW</span>}
                    </div>
                    <p className="mt-1 text-sm text-forest-800">
                      {dates} · {e.guests ? `${e.guests} guests` : "guests not given"}
                    </p>
                    <p className="mt-1 text-xs text-pebble-600">
                      Received {e.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}
                    </p>
                  </div>
                  <EnquiryActions id={e.id} status={e.status} />
                </div>
                {e.message && <p className="mt-3 rounded-xl bg-cream-50 p-3 text-sm whitespace-pre-line text-forest-800">{e.message}</p>}
                <div className="mt-4 flex flex-wrap gap-2 text-sm">
                  <a href={whatsappLink(wa, `Hi ${e.name.split(" ")[0]}, thank you for your enquiry about Verdant Villa!`)} target="_blank" rel="noopener" className="btn-whatsapp !px-4 !py-2">
                    WhatsApp {e.phone}
                  </a>
                  <a href={`tel:${e.phone.replace(/[^\d+]/g, "")}`} className="btn-outline !px-4 !py-2">Call</a>
                  {e.email && <a href={`mailto:${e.email}`} className="btn-outline !px-4 !py-2">Email</a>}
                </div>
                {e.notifyError && (
                  <p className="mt-3 text-xs text-pebble-600">
                    Alerts: WhatsApp {e.whatsappSent ? "✓" : "✗"} · Email {e.emailSent ? "✓" : "✗"} ({e.notifyError})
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
