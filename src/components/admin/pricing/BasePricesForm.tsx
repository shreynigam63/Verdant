"use client";
import { useActionState, useState } from "react";
import { saveBasePrices } from "@/app/admin/actions/pricing";
import type { FormState } from "@/lib/validation";
import type { PricingConfig } from "@/lib/pricing/engine";
import { draftBase } from "@/lib/pricing/draft";
import { ChangePreview, formRecord, type PreviewContext } from "./ChangePreview";

export type BaseValues = {
  weekdayPrice: number;
  weekendPrice: number;
  minNights: number;
  baseGuests: number;
  extraGuestPrice: number;
  cleaningFee: number;
  securityDeposit: number;
  bookingWindowMonths: number;
};

const FIELDS: { name: keyof BaseValues; label: string; hint: string; rupees?: boolean }[] = [
  { name: "weekdayPrice", label: "Weekday night", hint: "Sunday to Thursday nights, whole villa", rupees: true },
  { name: "weekendPrice", label: "Weekend night", hint: "Friday and Saturday nights", rupees: true },
  { name: "minNights", label: "Minimum stay (nights)", hint: "Seasons and special dates can set their own" },
  { name: "baseGuests", label: "Guests included in the price", hint: "Guests above this pay the extra guest charge" },
  { name: "extraGuestPrice", label: "Extra guest charge", hint: "Per extra guest, per night. 0 = no charge", rupees: true },
  { name: "cleaningFee", label: "Cleaning fee", hint: "Once per stay. 0 = none", rupees: true },
  { name: "securityDeposit", label: "Security deposit", hint: "Refundable, shown separately. 0 = none", rupees: true },
  { name: "bookingWindowMonths", label: "Take bookings up to (months ahead)", hint: "e.g. 12" },
];

export function BasePricesForm({ values, ctx }: { values: BaseValues; ctx: PreviewContext }) {
  const [draft, setDraft] = useState<PricingConfig | null>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const r = await saveBasePrices(prev, fd);
    if (r.ok) setDraft(null);
    return r;
  }, { ok: false });
  return (
    <form action={action} onChange={(e) => setDraft(draftBase(ctx.config, formRecord(e.currentTarget)))} className="card p-5 sm:p-6">
      <h2 className="text-2xl text-forest-900">Standard prices</h2>
      <p className="mt-1 text-sm text-pebble-600">Used for every night that isn&apos;t in a season or a special date. Your Availability page appears on the website once both night prices are filled in.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.name}>
            <label htmlFor={f.name} className="label">
              {f.label}
            </label>
            <div className="relative">
              {f.rupees && <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-pebble-600">₹</span>}
              <input
                id={f.name}
                name={f.name}
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                defaultValue={state.values?.[f.name] ?? values[f.name]}
                className={`field ${f.rupees ? "!pl-8" : ""}`}
              />
            </div>
            {state.errors?.[f.name] ? <p className="mt-1 text-sm text-wood-700">{state.errors[f.name]}</p> : <p className="mt-1 text-xs text-pebble-600">{f.hint}</p>}
          </div>
        ))}
      </div>
      <ChangePreview ctx={ctx} draft={draft} />
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button className="btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Save prices"}
        </button>
        {state.message && <p className={`text-sm ${state.ok ? "text-leaf-600" : "text-wood-700"}`}>{state.message}</p>}
      </div>
    </form>
  );
}
