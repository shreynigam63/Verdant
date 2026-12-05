"use client";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { srcSet } from "@/lib/cloudinary-url";

// The full-screen viewer only downloads when a visitor taps a photo.
const GalleryLightbox = dynamic(() => import("./GalleryLightbox"), { ssr: false });

export type GalleryPhoto = { id: number; url: string; alt: string; title: string; width: number | null; height: number | null; category: string | null };

export function GalleryGrid({ photos, categories }: { photos: GalleryPhoto[]; categories: { slug: string; name: string }[] }) {
  const [active, setActive] = useState<string>("all");
  const [index, setIndex] = useState(-1);

  const tabs = categories.filter((c) => photos.some((p) => p.category === c.slug));
  const shown = useMemo(() => (active === "all" ? photos : photos.filter((p) => p.category === active)), [photos, active]);
  const slides = useMemo(
    () =>
      shown.map((p) => {
        const ratio = p.width && p.height ? p.height / p.width : 2 / 3;
        const sources = srcSet(p.url)
          .filter((s) => !p.width || s.width <= p.width)
          .map((s) => ({ ...s, height: Math.round(s.width * ratio) }));
        const list = sources.length ? sources : [{ src: p.url, width: p.width ?? 1200, height: p.height ?? 800 }];
        return {
          src: list[list.length - 1].src,
          alt: p.alt,
          description: p.title || undefined,
          srcSet: list,
          width: list[list.length - 1].width,
          height: list[list.length - 1].height,
        };
      }),
    [shown],
  );

  return (
    <>
      {tabs.length > 1 && (
        <div className="sticky top-16 z-20 -mx-5 mb-8 overflow-x-auto bg-cream-50/90 px-5 py-3 backdrop-blur sm:top-20 sm:mx-0 sm:px-0">
          <div className="flex w-max gap-2" role="tablist" aria-label="Photo categories">
            {[{ slug: "all", name: "All" }, ...tabs].map((t) => (
              <button
                key={t.slug}
                role="tab"
                aria-selected={active === t.slug}
                onClick={() => setActive(t.slug)}
                className={`rounded-full px-5 py-2 text-sm font-medium whitespace-nowrap transition ${
                  active === t.slug ? "bg-forest-800 text-cream-50" : "bg-white text-forest-800 hover:bg-cream-200"
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="columns-2 gap-3 sm:columns-3 sm:gap-4 lg:columns-4">
        {shown.map((p, i) => (
          <button
            key={p.id}
            onClick={() => setIndex(i)}
            className="group relative mb-3 block w-full overflow-hidden rounded-xl bg-cream-200 sm:mb-4"
            aria-label={`Open photo: ${p.alt || p.title || "Verdant Villa"}`}
          >
            <Image
              src={p.url}
              alt={p.alt || p.title || "Verdant Villa"}
              width={p.width ?? 1200}
              height={p.height ?? 800}
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
              className="h-auto w-full transition duration-700 ease-soft group-hover:scale-[1.04]"
            />
          </button>
        ))}
      </div>

      {index >= 0 && <GalleryLightbox slides={slides} index={index} onClose={() => setIndex(-1)} />}
    </>
  );
}
