import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { hasVideos } from "@/lib/media";
import { availabilityEnabled } from "@/lib/booking";
import { offersVisible } from "@/lib/offers";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages = ["", "/gallery", "/contact", "/privacy"];
  if (await availabilityEnabled()) pages.splice(2, 0, "/availability");
  if (await offersVisible()) pages.splice(3, 0, "/offers");
  if (await hasVideos()) pages.push("/videos");
  return pages.map((p) => ({
    url: `${base}${p}`,
    lastModified: new Date(),
    changeFrequency: p === "" ? "weekly" : "monthly",
    priority: p === "" ? 1 : p === "/privacy" ? 0.2 : 0.7,
  }));
}
