"use client";
import { useState } from "react";
import { instagramEmbed, youtubeEmbed, youtubeThumb } from "@/lib/embeds";
import { videoPosterUrl, videoUrl } from "@/lib/cloudinary-url";
import { InstagramIcon, PlayIcon } from "./icons";

export type VideoData = {
  id: number;
  kind: "VIDEO" | "EMBED" | "IMAGE";
  url: string;
  title: string;
  embedProvider: "YOUTUBE" | "INSTAGRAM" | null;
  embedId: string | null;
  width: number | null;
  height: number | null;
};

/** One video. Embeds only load after a tap, so the page stays fast. */
export function VideoTile({ v }: { v: VideoData }) {
  const [playing, setPlaying] = useState(false);
  const portrait = v.embedProvider === "INSTAGRAM" || (v.width && v.height && v.height > v.width);
  const aspect = portrait ? "aspect-[9/16]" : "aspect-video";

  let body: React.ReactNode;
  if (v.kind === "VIDEO") {
    body = (
      <video controls playsInline preload="none" poster={videoPosterUrl(v.url, 960)} className={`${aspect} w-full bg-forest-950 object-cover`}>
        <source src={videoUrl(v.url, 1280)} type="video/mp4" />
      </video>
    );
  } else if (v.embedProvider === "YOUTUBE" && v.embedId) {
    body = playing ? (
      <iframe
        src={youtubeEmbed(v.embedId)}
        title={v.title || "Video"}
        className={`${aspect} w-full`}
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
      />
    ) : (
      <button onClick={() => setPlaying(true)} className={`group relative block ${aspect} w-full overflow-hidden bg-forest-900`} aria-label={`Play ${v.title || "video"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={youtubeThumb(v.embedId)} alt="" loading="lazy" className="h-full w-full object-cover opacity-90 transition duration-700 group-hover:scale-105" />
        <PlayBadge />
      </button>
    );
  } else if (v.embedProvider === "INSTAGRAM" && v.embedId) {
    body = playing ? (
      <iframe src={instagramEmbed(v.embedId)} title={v.title || "Instagram reel"} className="h-[640px] w-full bg-white" loading="lazy" allowFullScreen />
    ) : (
      <button onClick={() => setPlaying(true)} className={`leaf-pattern group relative flex ${aspect} max-h-[640px] w-full flex-col items-center justify-center gap-3 text-cream-50`} aria-label={`Play ${v.title || "Instagram reel"}`}>
        <InstagramIcon className="h-10 w-10" />
        <span className="text-sm tracking-wide">Tap to watch on Instagram</span>
        <PlayBadge />
      </button>
    );
  }

  return (
    <figure className="card overflow-hidden">
      {body}
      {v.title && <figcaption className="px-5 py-4 font-serif text-xl text-forest-900">{v.title}</figcaption>}
    </figure>
  );
}

function PlayBadge() {
  return (
    <span className="absolute inset-0 flex items-center justify-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-cream-50/90 text-forest-900 shadow-lg transition group-hover:scale-110">
        <PlayIcon className="ml-1 h-7 w-7" />
      </span>
    </span>
  );
}
