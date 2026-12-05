import "server-only";
import { enquiryAlertText, type EnquiryForAlert } from "./message";
import { sendOwnerWhatsApp } from "./whatsapp";
import { sendOwnerEmail } from "./email";

export type NotifyResult = { whatsapp: boolean; email: boolean; errors: string[] };

/** Sends the owner a WhatsApp alert AND an email for a new enquiry. Never throws. */
export async function notifyOwner(e: EnquiryForAlert): Promise<NotifyResult> {
  const text = enquiryAlertText(e);
  const [wa, em] = await Promise.allSettled([
    sendOwnerWhatsApp(text),
    sendOwnerEmail({
      subject: `New ${e.kind.toLowerCase()} from ${e.name}`,
      text,
      replyTo: e.email,
    }),
  ]);
  const errors: string[] = [];
  if (wa.status === "rejected") errors.push(String(wa.reason?.message ?? wa.reason));
  else if (wa.value === "skipped") errors.push("WhatsApp alerts are not set up yet.");
  if (em.status === "rejected") errors.push(String(em.reason?.message ?? em.reason));
  else if (em.value === "skipped") errors.push("Email alerts are not set up yet.");
  for (const err of errors) console.warn("[notify]", err);
  return {
    whatsapp: wa.status === "fulfilled" && wa.value === "sent",
    email: em.status === "fulfilled" && em.value === "sent",
    errors,
  };
}
