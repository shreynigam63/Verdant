import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/site/PageHeader";
import { OfferCard } from "@/components/site/OfferBanner";
import { CheckIcon } from "@/components/site/icons";
import { getPublicOffers } from "@/lib/offers";

export const metadata: Metadata = {
  title: "Offers",
  description: "Current offers and promo codes for Verdant Villa, a private 3-bedroom villa with an infinity pool near Karjat.",
  alternates: { canonical: "/offers" },
};

export default async function OffersPage() {
  const { offers, rules } = await getPublicOffers();

  return (
    <>
      <PageHeader eyebrow="Offers" title="Special offers" intro="Save on your stay at Verdant Villa. If more than one offer fits your dates, you automatically get the biggest saving." />
      <section className="container-x py-12 sm:py-16">
        {offers.length === 0 && rules.length === 0 && (
          <div className="text-center">
            <p className="text-lg text-forest-800">There are no offers right now. Check back soon, or follow us on Instagram for the next one.</p>
            <Link href="/availability" className="btn-primary mt-6">See dates & prices</Link>
          </div>
        )}
        {offers.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2">
            {offers.map((o) => (
              <OfferCard key={o.id} offer={o} />
            ))}
          </div>
        )}
        {rules.length > 0 && (
          <div className={offers.length ? "mt-12" : ""}>
            <h2 className="text-3xl text-forest-900">Always-on savings</h2>
            <ul className="mt-5 grid gap-4 md:grid-cols-2">
              {rules.map((r) => (
                <li key={r.title} className="card flex gap-4 p-5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-leaf-100 text-leaf-600">
                    <CheckIcon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block font-semibold text-forest-900">{r.title}</span>
                    <span className="text-sm text-forest-800/80">{r.text} Applied automatically when you pick your dates.</span>
                  </span>
                </li>
              ))}
            </ul>
            <Link href="/availability" className="btn-primary mt-8">See dates & prices</Link>
          </div>
        )}
      </section>
    </>
  );
}
