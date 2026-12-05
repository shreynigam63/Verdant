// Signed login sessions. Used by both the proxy (route guard) and server code.
// Keep this file free of database / Node-only imports.
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "vv_session";
export const SESSION_DAYS = 7;

function key(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set and at least 32 characters long.");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(email: string): Promise<string> {
  return new SignJWT({ role: "owner" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(email)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(key());
}

export async function verifySessionToken(token: string | undefined): Promise<{ email: string } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (payload.role !== "owner" || typeof payload.sub !== "string") return null;
    // Sessions stop working if ADMIN_EMAIL is changed in Render.
    if (payload.sub.toLowerCase() !== (process.env.ADMIN_EMAIL ?? "").toLowerCase()) return null;
    return { email: payload.sub };
  } catch {
    return null;
  }
}
