import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { PageHeader } from "@/components/site/PageHeader";
import { BookingWidget } from "@/components/site/BookingWidget";
import { getSettings } from "@/lib/settings";
import { availabilityEnabled, getBusyNights, getPricingConfig, getWindow } from "@/lib/booking";
import { syncAirbnbIfStale } from "@/lib/calendar/airbnb-sync";
import { formatINR } from "@/lib/pricing/format";
import { getPublicOffers } from "@/lib/offers";
import { OfferStrip } from "@/components/site/OfferBanner";

export const metadata: Metadata = {
  title: "Availability & Prices",
  description: "Check available dates and nightly prices for Verdant Villa near Karjat, and send a booking request. Sleeps 12 in 3 bedrooms, with an infinity pool.",
  alternates: { canonical: "/availability" },
};

export default async function AvailabilityPage({ searchParams }: { searchParams: Promise<{ code?: string | string[] }> }) {
  const { code } = await searchParams;
  const initialCode = (Array.isArray(code) ? code[0] : code)?.trim().toUpperCase().slice(0, 20) ?? "";
  const [s, enabled] = await Promise.all([getSettings(), availabilityEnabled()]);
  // Refresh our copy of the Airbnb calendar in the background, for the next visitor.
  after(() => syncAirbnbIfStale(15));

  if (!enabled) {
    return (
      <>
        <PageHeader eyebrow="Availability & Prices" title="Plan your stay" />
        <section className="container-x py-16 text-center">
          <p className="text-lg text-forest-800">Online prices are coming soon. Send us your dates and we&apos;ll reply quickly.</p>
          <Link href="/contact#enquire" className="btn-primary mt-6">Send an enquiry</Link>
        </section>
      </>
    );
  }

  const [config, win, { offers }] = await Promise.all([getPricingConfig(), getWindow(), getPublicOffers()]);
  const busy = await getBusyNights(win.today, win.lastNight);

  return (
    <>
      <PageHeader
        eyebrow="Availability & Prices"
        title="Plan your stay"
        intro={`Pick your dates to see the price for the whole villa (up to ${s.maxGuests} guests). Weekday nights from ${formatINR(config.weekdayPrice)}.`}
      />
      <section className="container-x py-10 sm:py-14">
        {offers.length > 0 && <OfferStrip offers={offers} />}
        <BookingWidget config={config} busy={[...busy]} win={win} villaName={s.villaName} whatsappNumber={s.whatsappNumber} initialCode={initialCode} />
      </section>

      <section className="container-x pb-20">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            ["1", "Send a request", "Pick your dates and send your details. There's no payment at this step."],
            ["2", "We confirm", "We check your dates and get back to you on WhatsApp or by phone, usually within a few hours."],
            ["3", "Pay & you're booked", "We share payment details. Your dates are blocked once payment is received."],
          ].map(([n, t, d]) => (
            <div key={n} className="card p-6">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-leaf-100 font-semibold text-forest-800">{n}</span>
              <h2 className="mt-4 text-2xl text-forest-900">{t}</h2>
              <p className="mt-2 text-sm leading-relaxed text-forest-800/80">{d}</p>
            </div>
          ))}
        </div>
        {(s.checkInTime || s.checkOutTime) && (
          <p className="mt-6 text-center text-sm text-pebble-600">
            {s.checkInTime && `Check-in from ${s.checkInTime}`}
            {s.checkInTime && s.checkOutTime && " · "}
            {s.checkOutTime && `Check-out by ${s.checkOutTime}`}
          </p>
        )}
      </section>
    </>
  );
}
