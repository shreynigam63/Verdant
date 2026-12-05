import { z } from "zod";

const dateStr = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => v === undefined || /^\d{4}-\d{2}-\d{2}$/.test(v), "Please choose a valid date");

// Fields shared by the enquiry form and the booking request form.
const contactFields = {
  name: z.string().trim().min(2, "Please enter your name").max(100),
  phone: z
    .string()
    .trim()
    .refine((v) => {
      const digits = v.replace(/\D/g, "");
      return /^[+\d\s()-]+$/.test(v) && digits.length >= 10 && digits.length <= 15;
    }, "Please enter a valid phone number"),
  email: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => v === undefined || z.email().safeParse(v).success, "Please enter a valid email"),
  message: z.string().trim().max(2000).optional().default(""),
  consent: z.literal("on", { error: "Please agree so we can contact you" }),
};

/** Booking request: dates and guests are checked again by the price calculator. */
export const bookingRequestSchema = z.object({
  ...contactFields,
  checkIn: z.string().trim(),
  checkOut: z.string().trim(),
  guests: z.coerce.number().int().catch(0),
  promoCode: z.string().trim().max(30).optional().default(""),
  expectedTotal: z.coerce.number().int().optional().catch(undefined),
});

export const enquirySchema = z
  .object({
    name: contactFields.name,
    phone: contactFields.phone,
    email: contactFields.email,
    checkIn: dateStr,
    checkOut: dateStr,
    guests: z.coerce.number().int().min(1, "At least 1 guest").max(50).optional().catch(undefined),
    message: contactFields.message,
    consent: contactFields.consent,
  })
  .superRefine((d, ctx) => {
    const today = new Date().toISOString().slice(0, 10);
    if (d.checkIn && d.checkIn < today) {
      ctx.addIssue({ code: "custom", path: ["checkIn"], message: "Check-in can't be in the past" });
    }
    if (d.checkIn && d.checkOut && d.checkOut <= d.checkIn) {
      ctx.addIssue({ code: "custom", path: ["checkOut"], message: "Check-out must be after check-in" });
    }
  });

export type EnquiryInput = z.infer<typeof enquirySchema>;

export type FormState = {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>; // what the visitor typed, so the form can be re-filled after an error
};

/** Text values from a submitted form (used to re-fill it after an error). */
export function formValues(fd: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string") out[k] = v.slice(0, 4000);
  return out;
}

export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const k = String(issue.path[0] ?? "form");
    if (!out[k]) out[k] = issue.message;
  }
  return out;
}
