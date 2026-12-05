"use server";
import { after } from "next/server";
import { db } from "@/lib/db";
import { bookingRequestSchema, fieldErrors, formValues, type FormState } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { visitorKey } from "@/lib/client-ip";
import { notifyOwner } from "@/lib/notify";
import { siteUrl } from "@/lib/env";
import { availabilityEnabled, getBusyNights, getPricingConfig, getWindow } from "@/lib/booking";
import { syncAirbnbIfStale } from "@/lib/calendar/airbnb-sync";
import { quote, quoteSummary } from "@/lib/pricing/engine";
import { addDays, fromISO, isISODate } from "@/lib/pricing/dates";

export async function submitBookingRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  // Spam trap: real people never see or fill the "website" field.
  if (formData.get("website")) return { ok: true, message: "Thank you! We'll be in touch soon." };
  const values = formValues(formData);

  const parsed = bookingRequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: "Please check the highlighted fields.", errors: fieldErrors(parsed.error), values };
  if (!(await availabilityEnabled())) return { ok: false, message: "Online requests aren't open yet. Please WhatsApp us.", values };

  if (!(await rateLimit(`booking:${await visitorKey()}`, 5, 60 * 60))) {
    return { ok: false, message: "You've sent several requests already. Please WhatsApp us instead.", values };
  }

  const d = parsed.data;
  // Make sure we have Airbnb's latest bookings before checking the dates.
  await syncAirbnbIfStale(10);
  const [config, win] = await Promise.all([getPricingConfig(), getWindow()]);
  const busy = isISODate(d.checkIn) && isISODate(d.checkOut) && d.checkOut > d.checkIn ? await getBusyNights(d.checkIn, addDays(d.checkOut, -1)) : new Set<string>();
  const q = quote(config, busy, d, win);
  if (!q.ok) return { ok: false, message: q.error, errors: { [q.field]: q.error }, values };

  const request = await db.bookingRequest.create({
    data: {
      name: d.name,
      phone: d.phone,
      email: d.email ?? null,
      checkIn: fromISO(q.checkIn),
      checkOut: fromISO(q.checkOut),
      guests: q.guests,
      message: d.message,
      total: q.total,
      quote: q,
    },
  });

  // Alert the owner after replying, so the form feels instant.
  after(async () => {
    const result = await notifyOwner({
      id: request.id,
      kind: "Booking request",
      name: request.name,
      phone: request.phone,
      email: request.email,
      checkIn: request.checkIn,
      checkOut: request.checkOut,
      guests: request.guests,
      message: request.message,
      extra: ["", ...quoteSummary(q)],
      dashboardUrl: `${siteUrl()}/admin/bookings`,
    });
    await db.bookingRequest.update({
      where: { id: request.id },
      data: { whatsappSent: result.whatsapp, emailSent: result.email, notifyError: result.errors.length ? result.errors.join(" | ") : null },
    });
  });

  return { ok: true, message: "Thank you! We've received your booking request and will confirm on WhatsApp or by phone shortly." };
}
