import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Hero } from "@/components/site/Hero";
import { availabilityEnabled } from "@/lib/booking";
import { getPublicOffers } from "@/lib/offers";
import { OfferBanner } from "@/components/site/OfferBanner";
import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import {
  ArrowIcon,
  BedIcon,
  CheckIcon,
  GlassIcon,
  LeafIcon,
  MountainIcon,
  PinIcon,
  PoolIcon,
  UsersIcon,
  WhatsAppIcon,
} from "@/components/site/icons";
import { getHero, getImages } from "@/lib/media";
import { getSettings } from "@/lib/settings";
import { ogImageUrl, videoPosterUrl } from "@/lib/cloudinary-url";
import { whatsappLink } from "@/lib/whatsapp-link";

export async function generateMetadata(): Promise<Metadata> {
  const [s, hero] = await Promise.all([getSettings(), getHero()]);
  const img = hero ? (hero.kind === "VIDEO" ? videoPosterUrl(hero.url) : ogImageUrl(hero.url)) : undefined;
  return {
    title: { absolute: `${s.villaName} | Private villa with infinity pool near Karjat` },
    description: s.seoDescription,
    alternates: { canonical: "/" },
    openGraph: { title: s.villaName, description: s.seoDescription, ...(img ? { images: [{ url: img, width: 1200, height: 630 }] } : {}) },
  };
}

const HIGHLIGHTS = [
  { slug: "pool", icon: PoolIcon, title: "Infinity pool", text: "Swim to the edge and take in a full 360° sweep of the Sahyadri hills." },
  { slug: "glass-room", icon: GlassIcon, title: "Glass room open to the sky", text: "Rain, stars or sunshine: watch it all from a room made of light." },
  { slug: "garden", icon: LeafIcon, title: "Lush garden", text: "Green lawns and planting made for slow mornings and long evenings." },
  { slug: "views", icon: MountainIcon, title: "Mountain views", text: "Wake up to mist on the hills and fall asleep to quiet countryside." },
];

export default async function HomePage() {
  const [s, hero, images, { offers, rules }] = await Promise.all([getSettings(), getHero(), getImages(), getPublicOffers()]);
  const bookHref = (await availabilityEnabled()) ? "/availability" : "/contact#enquire";
  const bySlug = (slug: string) => images.find((i) => i.category?.slug === slug);
  const preview = images.filter((i) => i.id !== hero?.id).slice(0, 6);

  return (
    <>
      <Hero media={hero} title={s.villaName} tagline={s.tagline} whatsappNumber={s.whatsappNumber} bookHref={bookHref} />

      {offers[0] && <OfferBanner offer={offers[0]} more={offers.length - 1 + rules.length} />}

      {/* Intro */}
      <section className="container-x py-20 sm:py-28">
        <div className="grid gap-12 md:grid-cols-[1.3fr_1fr] md:items-center">
          <Reveal>
            <SectionHeading eyebrow="Welcome" title="Your private escape in the hills">
              <p>{s.intro}</p>
            </SectionHeading>
          </Reveal>
          <Reveal delay={150}>
            <ul className="grid grid-cols-2 gap-4">
              {[
                { icon: UsersIcon, k: `${s.maxGuests}`, v: "guests" },
                { icon: BedIcon, k: `${s.bedrooms}`, v: "bedrooms" },
                { icon: PoolIcon, k: "Infinity", v: "pool" },
                { icon: PinIcon, k: "Karjat", v: "Maharashtra" },
              ].map(({ icon: Icon, k, v }) => (
                <li key={v} className="card flex flex-col gap-2 p-5">
                  <Icon className="h-6 w-6 text-leaf-500" />
                  <span className="font-serif text-3xl leading-none text-forest-900">{k}</span>
                  <span className="text-sm text-pebble-600">{v}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Highlights */}
      <section className="bg-cream-100 py-20 sm:py-28">
        <div className="container-x">
          <Reveal>
            <SectionHeading eyebrow="Highlights" title="Made for slow, beautiful days" />
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {HIGHLIGHTS.map((h, i) => {
              const img = bySlug(h.slug);
              const Icon = h.icon;
              return (
                <Reveal key={h.slug} delay={i * 90} as="article" className="group relative h-80 overflow-hidden rounded-3xl bg-forest-800 text-cream-50 sm:h-96">
                  {img ? (
                    <Image
                      src={img.url}
                      alt={img.alt || h.title}
                      fill
                      sizes="(min-width: 640px) 50vw, 100vw"
                      className="object-cover transition duration-[1.2s] ease-soft group-hover:scale-105"
                    />
                  ) : (
                    <div className="leaf-pattern absolute inset-0" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-950/85 via-forest-950/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                    <Icon className="h-7 w-7 text-leaf-200" />
                    <h3 className="mt-3 text-3xl">{h.title}</h3>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed text-cream-100/85">{h.text}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Amenities */}
      {s.amenities.length > 0 && (
        <section className="container-x py-20 sm:py-28">
          <div className="grid gap-12 md:grid-cols-2 md:items-start">
            <Reveal>
              <SectionHeading eyebrow="Amenities" title="Everything you need, nothing you don't" />
            </Reveal>
            <Reveal delay={120}>
              <ul className="grid gap-3">
                {s.amenities.map((a) => (
                  <li key={a} className="flex items-start gap-3 border-b border-cream-200 pb-3 text-forest-800">
                    <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-leaf-500" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>
      )}

      {/* Gallery preview */}
      {preview.length > 0 && (
        <section className="pb-20 sm:pb-28">
          <div className="container-x flex items-end justify-between gap-4">
            <Reveal>
              <SectionHeading eyebrow="Gallery" title="A glimpse of Verdant" />
            </Reveal>
            <Link href="/gallery" className="hidden items-center gap-2 text-sm font-semibold text-forest-800 hover:text-leaf-600 sm:flex">
              View all photos <ArrowIcon className="h-4 w-4" />
            </Link>
          </div>
          <div className="container-x mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {preview.map((img, i) => (
              <Reveal key={img.id} delay={i * 60} className={`relative overflow-hidden rounded-2xl bg-cream-200 ${i === 0 ? "col-span-2 row-span-2 aspect-square sm:aspect-auto" : "aspect-square"} ${i === 5 ? "hidden sm:block" : ""}`}>
                <Link href="/gallery" aria-label="Open gallery">
                  <Image src={img.url} alt={img.alt || img.title || "Verdant Villa"} fill sizes="(min-width: 640px) 33vw, 50vw" className="object-cover transition duration-700 hover:scale-105" />
                </Link>
              </Reveal>
            ))}
          </div>
          <div className="container-x mt-8 sm:hidden">
            <Link href="/gallery" className="btn-outline w-full">
              View all photos
            </Link>
          </div>
        </section>
      )}

      {/* Call to action */}
      <section className="leaf-pattern text-cream-50">
        <div className="container-x py-20 text-center sm:py-28">
          <Reveal>
            <p className="eyebrow !text-leaf-200">Plan your stay</p>
            <h2 className="mx-auto mt-3 max-w-2xl text-4xl leading-tight sm:text-6xl">Ready for a few days of green and quiet?</h2>
            <p className="mx-auto mt-5 max-w-xl text-cream-100/85">
              Send us your dates and we&apos;ll get back to you quickly with availability and the best price for your group.
            </p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href={bookHref} className="btn-light !px-8 !py-4 text-base">
                Send an enquiry
              </Link>
              <a href={whatsappLink(s.whatsappNumber, `Hi! I'd like to check availability at ${s.villaName}.`)} className="btn-whatsapp !px-8 !py-4 text-base" data-track="whatsapp">
                <WhatsAppIcon /> WhatsApp us
              </a>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
