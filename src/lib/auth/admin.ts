import "server-only";
import { timingSafeEqual, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_DAYS, createSessionToken, verifySessionToken } from "./session";

/** Returns the logged-in owner, or null. */
export async function getAdmin() {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

/** Use at the top of every admin page and admin server action. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

function sha(s: string) {
  return createHash("sha256").update(s).digest();
}

/** Checks the email + password against ADMIN_EMAIL / ADMIN_PASSWORD (in constant time). */
export function checkCredentials(email: string, password: string): boolean {
  const expectedEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const expectedPassword = process.env.ADMIN_PASSWORD ?? "";
  if (!expectedEmail || expectedPassword.length < 8) return false;
  const emailOk = timingSafeEqual(sha(email.trim().toLowerCase()), sha(expectedEmail));
  const passOk = timingSafeEqual(sha(password), sha(expectedPassword));
  return emailOk && passOk;
}

export async function startSession(email: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, await createSessionToken(email), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function endSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
