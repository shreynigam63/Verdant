"use server";
import { redirect } from "next/navigation";
import { checkCredentials, endSession, startSession } from "@/lib/auth/admin";
import { clearRateLimit, rateLimit } from "@/lib/rate-limit";
import { visitorKey } from "@/lib/client-ip";

export async function login(_prev: { error?: string; email?: string }, formData: FormData): Promise<{ error?: string; email?: string }> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    return { error: "Login isn't set up yet: add ADMIN_EMAIL and ADMIN_PASSWORD in Render (see SETUP_GUIDE.md).", email };
  }

  const key = `login:${await visitorKey()}`;
  if (!(await rateLimit(key, 5, 15 * 60))) {
    return { error: "Too many attempts. Please wait 15 minutes and try again.", email };
  }
  if (!checkCredentials(email, password)) {
    return { error: "That email or password is not correct.", email };
  }
  await clearRateLimit(key);
  await startSession(email.trim().toLowerCase());
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}
