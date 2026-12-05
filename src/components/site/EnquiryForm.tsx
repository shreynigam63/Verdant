"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { submitEnquiry } from "@/app/(site)/contact/actions";
import type { FormState } from "@/lib/validation";
import { guestEnquiryText, whatsappLink } from "@/lib/whatsapp-link";
import { CheckIcon, WhatsAppIcon } from "./icons";

const initial: FormState = { ok: false };

export function EnquiryForm({ villaName, whatsappNumber, maxGuests }: { villaName: string; whatsappNumber: string; maxGuests: number }) {
  const [state, action, pending] = useActionState(submitEnquiry, initial);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState("");
  const today = new Date().toISOString().slice(0, 10);
  const err = (k: string) => state.errors?.[k];
  const val = (k: string) => state.values?.[k] ?? "";

  if (state.ok) {
    return (
      <div className="card flex flex-col items-center gap-4 p-10 text-center" role="status">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-leaf-100 text-leaf-600">
          <CheckIcon className="h-7 w-7" />
        </span>
        <h3 className="text-3xl text-forest-900">Enquiry sent</h3>
        <p className="max-w-sm text-forest-800/80">{state.message}</p>
        <a href={whatsappLink(whatsappNumber, guestEnquiryText({ villaName, checkIn, checkOut, guests: Number(guests) || undefined }))} className="btn-whatsapp mt-2" data-track="whatsapp">
          <WhatsAppIcon /> Need a faster reply? WhatsApp us
        </a>
      </div>
    );
  }

  const waText = guestEnquiryText({ villaName, checkIn, checkOut, guests: Number(guests) || undefined });

  return (
    <form action={action} className="card space-y-5 p-6 sm:p-8" noValidate>
      {state.message && !state.ok && (
        <p className="rounded-xl bg-wood-300/25 px-4 py-3 text-sm text-wood-700" role="alert">
          {state.message}
        </p>
      )}

      {/* Spam trap: hidden from people */}
      <div className="hidden" aria-hidden="true">
        <label>
          Website <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <Field label="Your name" name="name" error={err("name")}>
        <input id="name" name="name" defaultValue={val("name")} className="field" autoComplete="name" required maxLength={100} />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone / WhatsApp" name="phone" error={err("phone")}>
          <input id="phone" name="phone" defaultValue={val("phone")} type="tel" inputMode="tel" className="field" autoComplete="tel" placeholder="+91" required />
        </Field>
        <Field label="Email (optional)" name="email" error={err("email")}>
          <input id="email" name="email" defaultValue={val("email")} type="email" inputMode="email" className="field" autoComplete="email" />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Field label="Check-in" name="checkIn" error={err("checkIn")}>
          <input id="checkIn" name="checkIn" type="date" min={today} className="field" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
        </Field>
        <Field label="Check-out" name="checkOut" error={err("checkOut")}>
          <input id="checkOut" name="checkOut" type="date" min={checkIn || today} className="field" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
        </Field>
        <Field label="Guests" name="guests" error={err("guests")} className="col-span-2 sm:col-span-1">
          <select id="guests" name="guests" className="field" value={guests} onChange={(e) => setGuests(e.target.value)}>
            <option value="">Select</option>
            {Array.from({ length: maxGuests }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? "guest" : "guests"}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Message (optional)" name="message" error={err("message")}>
        <textarea id="message" name="message" defaultValue={val("message")} rows={4} className="field" maxLength={2000} placeholder="Tell us about your trip: occasion, arrival time, questions…" />
      </Field>

      <div>
        <label className="flex items-start gap-3 text-sm text-forest-800/85">
          <input type="checkbox" name="consent" defaultChecked={val("consent") === "on"} className="mt-1 h-4 w-4 accent-forest-800" required />
          <span>
            I agree that {villaName} may contact me about this enquiry by phone, WhatsApp or email. See our{" "}
            <Link href="/privacy" className="underline">
              privacy policy
            </Link>
            .
          </span>
        </label>
        {err("consent") && <p className="mt-1.5 text-sm text-wood-700">{err("consent")}</p>}
      </div>

      <div className="flex flex-col gap-3 pt-2 sm:flex-row">
        <button type="submit" className="btn-primary flex-1 !py-4 text-base" disabled={pending}>
          {pending ? "Sending…" : "Send enquiry"}
        </button>
        <a href={whatsappLink(whatsappNumber, waText)} className="btn-whatsapp flex-1 !py-4 text-base" data-track="whatsapp">
          <WhatsAppIcon /> Enquire on WhatsApp
        </a>
      </div>
    </form>
  );
}

export function Field({ label, name, error, children, className = "" }: { label: string; name: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={name} className="label">
        {label}
      </label>
      {children}
      {error && <p className="mt-1.5 text-sm text-wood-700">{error}</p>}
    </div>
  );
}
