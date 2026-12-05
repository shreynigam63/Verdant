// Formats the alert the owner receives for each new enquiry.
import { formatDateIN } from "@/lib/whatsapp-link";

export type EnquiryForAlert = {
  id: number;
  kind: string; // e.g. "Enquiry" or "Booking request"
  name: string;
  phone: string;
  email?: string | null;
  checkIn?: Date | null;
  checkOut?: Date | null;
  guests?: number | null;
  message?: string | null;
  extra?: string[]; // extra lines, e.g. a price quote
  dashboardUrl: string;
};

export function nightsBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export function enquiryAlertText(e: EnquiryForAlert): string {
  const lines = [`🌿 New ${e.kind} – Verdant Villa`, "", `Name: ${e.name}`, `Phone: ${e.phone}`];
  if (e.email) lines.push(`Email: ${e.email}`);
  if (e.checkIn && e.checkOut) {
    const n = nightsBetween(e.checkIn, e.checkOut);
    lines.push(`Dates: ${formatDateIN(e.checkIn)} → ${formatDateIN(e.checkOut)} (${n} night${n === 1 ? "" : "s"})`);
  } else if (e.checkIn) {
    lines.push(`Check-in: ${formatDateIN(e.checkIn)}`);
  }
  if (e.guests) lines.push(`Guests: ${e.guests}`);
  for (const l of e.extra ?? []) lines.push(l);
  if (e.message) lines.push("", `Message: ${e.message.slice(0, 500)}`);
  const digits = e.phone.replace(/\D/g, "");
  const waDigits = digits.length === 10 ? `91${digits}` : digits;
  lines.push("", `Reply on WhatsApp: https://wa.me/${waDigits}`, `Open in dashboard: ${e.dashboardUrl}`);
  return lines.join("\n");
}
