import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";

/** A one-way hash of the visitor's IP address (we never store the raw IP). */
export async function visitorKey(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  const salt = process.env.SESSION_SECRET ?? "";
  return createHash("sha256").update(ip + salt).digest("hex").slice(0, 32);
}
