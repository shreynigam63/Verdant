// Cloudinary request signing. Kept free of "server-only" so the deploy-time
// seed script can use it too. Never import this into browser code.
import { createHash } from "node:crypto";

/** Folder in your Cloudinary account where all website media is stored. */
export const CLOUDINARY_FOLDER = "verdant-villa";

/** Cloudinary's signature: SHA-1 of the sorted parameters followed by the API secret. */
export function signParams(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(toSign + apiSecret).digest("hex");
}
