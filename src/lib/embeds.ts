// Understands YouTube and Instagram links pasted by the owner.

export type ParsedEmbed =
  | { provider: "YOUTUBE"; id: string }
  | { provider: "INSTAGRAM"; id: string; type: "reel" | "p" | "tv" };

export function parseEmbedUrl(input: string): ParsedEmbed | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\./, "");
  const parts = url.pathname.split("/").filter(Boolean);

  if (host === "youtu.be" && parts[0]) return yt(parts[0]);
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.searchParams.get("v")) return yt(url.searchParams.get("v")!);
    if (["shorts", "embed", "live", "v"].includes(parts[0]) && parts[1]) return yt(parts[1]);
  }
  if (host === "instagram.com") {
    // /reel/CODE, /p/CODE, /tv/CODE, or /username/reel/CODE
    const i = parts.findIndex((p) => p === "reel" || p === "reels" || p === "p" || p === "tv");
    if (i >= 0 && parts[i + 1] && /^[A-Za-z0-9_-]+$/.test(parts[i + 1])) {
      const t = parts[i] === "reels" ? "reel" : (parts[i] as "reel" | "p" | "tv");
      return { provider: "INSTAGRAM", id: parts[i + 1], type: t };
    }
  }
  return null;
}

function yt(id: string): ParsedEmbed | null {
  return /^[A-Za-z0-9_-]{6,20}$/.test(id) ? { provider: "YOUTUBE", id } : null;
}

export function youtubeThumb(id: string) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export function youtubeEmbed(id: string) {
  return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
}

export function instagramEmbed(id: string) {
  return `https://www.instagram.com/p/${id}/embed/`;
}

export function canonicalEmbedUrl(e: ParsedEmbed): string {
  return e.provider === "YOUTUBE"
    ? `https://www.youtube.com/watch?v=${e.id}`
    : `https://www.instagram.com/${e.type}/${e.id}/`;
}
