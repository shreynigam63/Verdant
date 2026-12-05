import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { VideoTile } from "@/components/site/VideoTile";
import { getVideos } from "@/lib/media";

export const metadata: Metadata = {
  title: "Videos",
  description: "Watch Verdant Villa: tours of the infinity pool, glass room and mountain views near Karjat.",
  alternates: { canonical: "/videos" },
};

export default async function VideosPage() {
  const videos = await getVideos();
  return (
    <>
      <PageHeader eyebrow="Videos" title="See it in motion" intro="Short films and reels from the villa." />
      <section className="container-x py-12 sm:py-16">
        {videos.length === 0 ? (
          <p className="py-20 text-center text-pebble-600">Videos are coming soon.</p>
        ) : (
          <div className="grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((v) => (
              <VideoTile key={v.id} v={v} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
