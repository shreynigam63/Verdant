import "server-only";
import { env } from "@/lib/env";

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Sends an email to the owner via Resend. */
export async function sendOwnerEmail(opts: {
  subject: string;
  text: string;
  replyTo?: string | null;
}): Promise<"sent" | "skipped"> {
  const apiKey = env("RESEND_API_KEY");
  const to = env("NOTIFY_EMAIL_TO");
  if (!apiKey || !to) return "skipped";
  const from = env("EMAIL_FROM") ?? "Verdant Villa <onboarding@resend.dev>";

  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#1F3D2B">${escapeHtml(
    opts.text,
  )
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>')
    .replace(/\n/g, "<br>")}</div>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: to.split(",").map((s) => s.trim()),
      subject: opts.subject,
      text: opts.text,
      html,
      ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    throw new Error(`Email (Resend) failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
  }
  return "sent";
}
