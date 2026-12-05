import Image from "next/image";
import Link from "next/link";
import type { PublicOffer } from "@/lib/offers";
import { formatDay } from "@/lib/pricing/dates";
import { ArrowIcon } from "./icons";
import { CopyCode } from "./CopyCode";

const bookLink = (o: PublicOffer) => (o.code ? `/availability?code=${encodeURIComponent(o.code)}` : "/availability");

/** The headline offer on the Home page. */
export function OfferBanner({ offer, more }: { offer: PublicOffer; more: number }) {
  return (
    <section className="container-x pt-10 sm:pt-14" aria-label="Current offer">
      <div className="card grid overflow-hidden md:grid-cols-[1fr_1.2fr]">
        <div className="relative min-h-48 bg-forest-800">
          {offer.image ? (
            <Image src={offer.image.url} alt={offer.image.alt} fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />
          ) : (
            <div className="leaf-pattern absolute inset-0" />
          )}
          <span className="absolute top-4 left-4 rounded-full bg-wood-500 px-3 py-1 text-xs font-bold tracking-wider text-white uppercase">Offer</span>
        </div>
        <div className="flex flex-col justify-center gap-3 p-6 sm:p-8">
          <OfferBody offer={offer} />
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <Link href={bookLink(offer)} className="btn-primary">
              Check dates <ArrowIcon className="h-4 w-4" />
            </Link>
            {more > 0 && (
              <Link href="/offers" className="text-sm text-leaf-700 underline">
                See all offers
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function OfferBody({ offer }: { offer: PublicOffer }) {
  return (
    <>
      <h2 className="text-3xl leading-tight text-forest-900 sm:text-4xl">{offer.name}</h2>
      <p className="font-semibold text-leaf-700">{offer.summary}</p>
      {offer.bannerText && <p className="leading-relaxed text-forest-800/80">{offer.bannerText}</p>}
      {offer.code && (
        <p className="flex flex-wrap items-center gap-2 text-sm text-forest-800">
          Use code <CopyCode code={offer.code} />
        </p>
      )}
      <p className="text-xs text-pebble-600">Book by {formatDay(offer.until, { weekday: false, year: true })}</p>
    </>
  );
}

/** A full card for the Offers page. */
export function OfferCard({ offer }: { offer: PublicOffer }) {
  return (
    <article className="card overflow-hidden">
      {offer.image && (
        <div className="relative aspect-[16/9]">
          <Image src={offer.image.url} alt={offer.image.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
        </div>
      )}
      <div className="flex flex-col gap-3 p-6">
        <OfferBody offer={offer} />
        <Link href={bookLink(offer)} className="btn-primary mt-2 self-start">
          Check dates <ArrowIcon className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}

/** A slim line of offers above the Availability calendar. */
export function OfferStrip({ offers }: { offers: PublicOffer[] }) {
  return (
    <ul className="mb-6 flex flex-col gap-2">
      {offers.map((o) => (
        <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-leaf-100/70 px-4 py-3 text-sm text-forest-800">
          <span className="rounded-full bg-wood-500 px-2 py-0.5 text-[11px] font-bold tracking-wider text-white uppercase">Offer</span>
          <strong className="font-semibold">{o.name}:</strong> {o.summary}
          {o.code ? (
            <span className="flex items-center gap-2">
              · code <CopyCode code={o.code} />
            </span>
          ) : (
            <span className="text-pebble-600">· applied automatically</span>
          )}
        </li>
      ))}
    </ul>
  );
}
