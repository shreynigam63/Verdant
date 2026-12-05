import Image from "next/image";
import Link from "next/link";
import type { MediaItem } from "@/generated/prisma/client";
import { videoPosterUrl, videoUrl } from "@/lib/cloudinary-url";
import { whatsappLink } from "@/lib/whatsapp-link";
import { WhatsAppIcon } from "./icons";

export function Hero({
  media,
  title,
  tagline,
  whatsappNumber,
  bookHref,
}: {
  media: MediaItem | null;
  title: string;
  tagline: string;
  whatsappNumber: string;
  bookHref: string;
}) {
  return (
    <section className="relative flex min-h-[100svh] items-end overflow-hidden bg-forest-900 text-cream-50">
      <div className="absolute inset-0">
        {media?.kind === "VIDEO" ? (
          <video
            className="hero-zoom h-full w-full object-cover"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster={videoPosterUrl(media.url)}
            aria-hidden="true"
          >
            <source src={videoUrl(media.url, 1280)} type="video/mp4" />
          </video>
        ) : media?.kind === "IMAGE" ? (
          <Image
            src={media.url}
            alt={media.alt || title}
            fill
            priority
            sizes="100vw"
            className="hero-zoom object-cover"
          />
        ) : (
          <div className="leaf-pattern h-full w-full" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950/90 via-forest-950/50 to-forest-950/30" />
      </div>

      <div className="container-x relative pb-24 pt-32 [text-shadow:0_1px_18px_rgba(14,29,20,0.45)] sm:pb-28">
        <p className="eyebrow !text-leaf-200">Kashele · Karjat · Maharashtra</p>
        <h1 className="mt-4 max-w-3xl text-5xl leading-[1.02] sm:text-7xl lg:text-8xl">{title}</h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-cream-100/90 sm:text-xl">{tagline}</p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Link href={bookHref} className="btn-light !px-8 !py-4 text-base">
            Check availability
          </Link>
          <a href={whatsappLink(whatsappNumber, `Hi! I'd like to know more about ${title}.`)} className="btn-whatsapp !px-8 !py-4 text-base" data-track="whatsapp">
            <WhatsAppIcon /> WhatsApp us
          </a>
        </div>
      </div>
    </section>
  );
}
