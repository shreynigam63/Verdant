import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { GalleryGrid } from "@/components/site/GalleryGrid";
import { getCategories, getImages } from "@/lib/media";

export const metadata: Metadata = {
  title: "Photo Gallery",
  description: "Photos of Verdant Villa: the infinity pool, glass room, bedrooms, garden and mountain views near Karjat.",
  alternates: { canonical: "/gallery" },
};

export default async function GalleryPage() {
  const [images, categories] = await Promise.all([getImages(), getCategories()]);
  return (
    <>
      <PageHeader eyebrow="Gallery" title="Take a look around" intro="Tap any photo to see it full screen. Swipe to browse." />
      <section className="container-x py-10 sm:py-14">
        {images.length === 0 ? (
          <p className="py-20 text-center text-pebble-600">Photos are coming soon.</p>
        ) : (
          <GalleryGrid
            categories={categories.map((c) => ({ slug: c.slug, name: c.name }))}
            photos={images.map((i) => ({
              id: i.id,
              url: i.url,
              alt: i.alt,
              title: i.title,
              width: i.width,
              height: i.height,
              category: i.category?.slug ?? null,
            }))}
          />
        )}
      </section>
    </>
  );
}
