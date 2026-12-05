"use server";
import { requireAdmin } from "@/lib/auth/admin";
import { notifyOwner } from "@/lib/notify";
import { siteUrl } from "@/lib/env";

export async function sendTestNotification(): Promise<{ message: string }> {
  await requireAdmin();
  const today = new Date();
  const later = new Date(today.getTime() + 2 * 86_400_000);
  const r = await notifyOwner({
    id: 0,
    kind: "TEST enquiry",
    name: "Test Guest",
    phone: "+91 90000 00000",
    email: null,
    checkIn: today,
    checkOut: later,
    guests: 6,
    message: "This is a test alert from your Verdant Villa dashboard.",
    dashboardUrl: `${siteUrl()}/admin/enquiries`,
  });
  const parts = [`WhatsApp: ${r.whatsapp ? "sent ✓" : "not sent"}`, `Email: ${r.email ? "sent ✓" : "not sent"}`];
  if (r.errors.length) parts.push(`Details: ${r.errors.join(" | ")}`);
  return { message: parts.join(" · ") };
}
