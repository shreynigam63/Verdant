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
import { describeCampaign, quote, quoteSummary, type CampaignRule } from "@/lib/pricing/engine";
import { fromISO } from "@/lib/pricing/dates";
import { formatINR } from "@/lib/pricing/format";
import { findLiveCampaignByCode } from "@/lib/offers";

export type PromoResult = { ok: true; rule: CampaignRule; message: string } | { ok: false; message: string };

/** Checks a promo code typed by a guest. Rate-limited so codes can't be guessed. */
export async function checkPromoCode(code: string): Promise<PromoResult> {
  const clean = String(code ?? "").trim().toUpperCase();
  if (!clean) return { ok: false, message: "Please type your promo code." };
  if (!(await availabilityEnabled())) return { ok: false, message: "Online booking isn't open yet." };
  if (!(await rateLimit(`promo:${await visitorKey()}`, 20, 60 * 60))) return { ok: false, message: "Too many tries. Please WhatsApp us instead." };
  const rule = await findLiveCampaignByCode(clean);
  if (!rule) return { ok: false, message: "That code isn't valid right now. Please check the spelling." };
  return { ok: true, rule, message: `${rule.code}: ${describeCampaign(rule)}` };
}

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
  // The whole booking window, because high-demand prices depend on how full each month is.
  const busy = await getBusyNights(win.today, win.lastNight);
  let promo: CampaignRule | null = null;
  if (d.promoCode) {
    promo = await findLiveCampaignByCode(d.promoCode);
    if (!promo) return { ok: false, message: "That promo code isn't valid any more. Remove it or try another.", errors: { promoCode: "Not valid" }, values };
  }
  const q = quote(config, busy, d, win, { promo });
  if (!q.ok) return { ok: false, message: q.error, errors: { [q.field]: q.error }, values };
  if (d.expectedTotal !== undefined && d.expectedTotal !== q.total) {
    // Tell the browser the new total for this exact stay, so sending again goes through.
    const stayKey = [q.checkIn, q.checkOut, q.guests, promo?.code ?? ""].join("|");
    return { ok: false, message: `Prices for these dates just changed: the new total is ${formatINR(q.total)}. Please check and send again.`, errors: { expectedTotal: `${stayKey}|${q.total}` }, values };
  }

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
      discount: q.discount?.amount ?? 0,
      promoCode: q.discount?.code ?? null,
      campaignId: q.discount?.campaignId ?? null,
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
      extra: ["", ...quoteSummary(q), ...(request.promoCode ? [`Promo code: ${request.promoCode}`] : [])],
      dashboardUrl: `${siteUrl()}/admin/bookings`,
    });
    await db.bookingRequest.update({
      where: { id: request.id },
      data: { whatsappSent: result.whatsapp, emailSent: result.email, notifyError: result.errors.length ? result.errors.join(" | ") : null },
    });
  });

  return { ok: true, message: "Thank you! We've received your booking request and will confirm on WhatsApp or by phone shortly." };
}
