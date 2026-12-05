import "server-only";
import { createHash } from "node:crypto";
import { env } from "@/lib/env";

export const CLOUDINARY_FOLDER = "verdant-villa";

function config() {
  const cloudName = env("CLOUDINARY_CLOUD_NAME");
  const apiKey = env("CLOUDINARY_API_KEY");
  const apiSecret = env("CLOUDINARY_API_SECRET");
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary is not set up yet. Add the CLOUDINARY_* settings in Render (see SETUP_GUIDE.md).");
  }
  return { cloudName, apiKey, apiSecret };
}

/** Cloudinary's signature: SHA-1 of the sorted parameters followed by the API secret. */
export function signParams(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(toSign + apiSecret).digest("hex");
}

/** Gives the browser permission to upload one file directly to Cloudinary. */
export function signUpload() {
  const { cloudName, apiKey, apiSecret } = config();
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { folder: CLOUDINARY_FOLDER, timestamp };
  return {
    cloudName,
    apiKey,
    timestamp,
    folder: CLOUDINARY_FOLDER,
    signature: signParams(params, apiSecret),
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
  };
}

/** Permanently deletes a file from Cloudinary. */
export async function destroyAsset(publicId: string, resourceType: "image" | "video") {
  const { cloudName, apiKey, apiSecret } = config();
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signParams({ invalidate: "true", public_id: publicId, timestamp }, apiSecret);
  const body = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    invalidate: "true",
    api_key: apiKey,
    signature,
  });
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`, {
    method: "POST",
    body,
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Cloudinary delete failed (${res.status})`);
  const json = (await res.json()) as { result?: string };
  if (json.result !== "ok" && json.result !== "not found") {
    throw new Error(`Cloudinary delete failed: ${json.result}`);
  }
}

/** Only accept URLs that point at our own Cloudinary account. */
export function isOwnCloudinaryUrl(url: string): boolean {
  const cloudName = env("CLOUDINARY_CLOUD_NAME");
  return !!cloudName && url.startsWith(`https://res.cloudinary.com/${cloudName}/`);
}
