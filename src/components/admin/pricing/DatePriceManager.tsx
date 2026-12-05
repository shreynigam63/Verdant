"use client";
import { useActionState, useState, useTransition } from "react";
import { deleteDatePrice, saveDatePrices } from "@/app/admin/actions/pricing";
import type { FormState } from "@/lib/validation";
import type { DateRule, PricingConfig } from "@/lib/pricing/engine";
import { draftDates } from "@/lib/pricing/draft";
import { ChangePreview, formRecord, type PreviewContext } from "./ChangePreview";
import { formatDay } from "@/lib/pricing/dates";
import { formatINR } from "@/lib/pricing/format";

export function DatePriceManager({ dates, ctx }: { dates: DateRule[]; ctx: PreviewContext }) {
  const [draft, setDraft] = useState<PricingConfig | null>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const r = await saveDatePrices(prev, fd);
    if (r.ok) setDraft(null);
    return r;
  }, { ok: false });
  const [deleting, start] = useTransition();
  const v = (k: string) => (state.ok ? "" : (state.values?.[k] ?? ""));

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-2xl text-forest-900">Special dates</h2>
      <p className="mt-1 text-sm text-pebble-600">A price for particular nights, e.g. New Year&apos;s Eve or a long weekend. These beat seasons and standard prices.</p>

      {dates.length > 0 && (
        <ul className="mt-4 divide-y divide-cream-200 text-sm">
          {dates.map((d) => (
            <li key={d.date} className="flex items-center justify-between gap-3 py-2.5">
              <span>
                <span className="font-medium text-forest-900">{formatDay(d.date)}</span>
                <span className="text-pebble-600">
                  {" "}
                  · {formatINR(d.price)}
                  {d.minNights ? ` · min ${d.minNights} nights` : ""}
                  {d.label ? ` · ${d.label}` : ""}
                </span>
              </span>
              <button className="text-wood-700 hover:underline disabled:opacity-50" disabled={deleting} onClick={() => start(() => deleteDatePrice(d.date))}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}

      <form action={action} key={state.ok ? state.message : "form"} onChange={(e) => setDraft(draftDates(ctx.config, formRecord(e.currentTarget)))} className="mt-5 space-y-4 rounded-2xl bg-cream-50 p-4">
        <p className="font-semibold text-forest-900">Add a special price</p>
        {state.message && <p className={`text-sm ${state.ok ? "text-leaf-600" : "text-wood-700"}`}>{state.message}</p>}
        <div className="grid gap-3 sm:grid-cols-3">
          <DInput name="from" label="Night" type="date" defaultValue={v("from")} error={state.errors?.from} />
          <DInput name="to" label="Until night (optional)" type="date" defaultValue={v("to")} error={state.errors?.to} />
          <DInput name="price" label="Price per night (₹)" type="number" defaultValue={v("price")} error={state.errors?.price} />
          <DInput name="minNights" label="Minimum stay (optional)" type="number" defaultValue={v("minNights")} error={state.errors?.minNights} />
          <div className="sm:col-span-2">
            <DInput name="label" label="Label (optional, shown to guests)" defaultValue={v("label")} error={state.errors?.label} placeholder="e.g. New Year's Eve" />
          </div>
        </div>
        <ChangePreview ctx={ctx} draft={draft} />
        <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Save special price"}</button>
      </form>
    </section>
  );
}

function DInput({ name, label, type = "text", defaultValue, error, placeholder }: { name: string; label: string; type?: string; defaultValue?: string; error?: string; placeholder?: string }) {
  const id = `d-${name}`;
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} name={name} type={type} {...(type === "number" ? { min: 0, step: 1, inputMode: "numeric" as const } : {})} defaultValue={defaultValue} placeholder={placeholder} className="field" />
      {error && <p className="mt-1 text-sm text-wood-700">{error}</p>}
    </div>
  );
}
