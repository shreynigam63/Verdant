"use server";
import { after } from "next/server";
import { db } from "@/lib/db";
import { enquirySchema, fieldErrors, formValues, type FormState } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { visitorKey } from "@/lib/client-ip";
import { notifyOwner } from "@/lib/notify";
import { siteUrl } from "@/lib/env";

export async function submitEnquiry(_prev: FormState, formData: FormData): Promise<FormState> {
  // Spam trap: real people never see or fill the "website" field.
  if (formData.get("website")) return { ok: true, message: "Thank you! We'll be in touch soon." };

  const parsed = enquirySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, message: "Please check the highlighted fields.", errors: fieldErrors(parsed.error), values: formValues(formData) };
  }

  if (!(await rateLimit(`enquiry:${await visitorKey()}`, 5, 60 * 60))) {
    return { ok: false, message: "You've sent several enquiries already. Please WhatsApp us instead.", values: formValues(formData) };
  }

  const d = parsed.data;
  const enquiry = await db.enquiry.create({
    data: {
      name: d.name,
      phone: d.phone,
      email: d.email ?? null,
      checkIn: d.checkIn ? new Date(`${d.checkIn}T00:00:00Z`) : null,
      checkOut: d.checkOut ? new Date(`${d.checkOut}T00:00:00Z`) : null,
      guests: d.guests ?? null,
      message: d.message,
      sourcePage: "contact",
    },
  });

  // Send WhatsApp + email alerts after replying to the guest, so the form feels instant.
  after(async () => {
    const result = await notifyOwner({
      id: enquiry.id,
      kind: "Enquiry",
      name: enquiry.name,
      phone: enquiry.phone,
      email: enquiry.email,
      checkIn: enquiry.checkIn,
      checkOut: enquiry.checkOut,
      guests: enquiry.guests,
      message: enquiry.message,
      dashboardUrl: `${siteUrl()}/admin/enquiries`,
    });
    await db.enquiry.update({
      where: { id: enquiry.id },
      data: {
        whatsappSent: result.whatsapp,
        emailSent: result.email,
        notifyError: result.errors.length ? result.errors.join(" | ") : null,
      },
    });
  });

  return { ok: true, message: "Thank you! We've received your enquiry and will contact you shortly." };
}
