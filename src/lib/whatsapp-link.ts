// Builds "click to chat" WhatsApp links (works on phones and computers).
export function whatsappLink(number: string, text?: string): string {
  const digits = number.replace(/\D/g, "");
  const q = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${digits}${q}`;
}

export function formatDateIN(d: Date | string | null | undefined): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Message a guest sends when they tap "Enquire on WhatsApp". */
export function guestEnquiryText(opts: {
  villaName: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
}): string {
  const lines = [`Hi! I'd like to enquire about staying at ${opts.villaName}.`];
  if (opts.checkIn && opts.checkOut) {
    lines.push(`Dates: ${formatDateIN(opts.checkIn)} to ${formatDateIN(opts.checkOut)}`);
  }
  if (opts.guests) lines.push(`Guests: ${opts.guests}`);
  return lines.join("\n");
}
