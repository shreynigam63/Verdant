// Custom loader for next/image: lets Cloudinary resize and convert images
// (WebP/AVIF) so phones download small, sharp pictures.
import { imageUrl } from "./cloudinary-url";

export default function cloudinaryLoader({ src, width }: { src: string; width: number; quality?: number }) {
  if (src.includes("res.cloudinary.com")) return imageUrl(src, width);
  return `${src}${src.includes("?") ? "&" : "?"}w=${width}`;
}
