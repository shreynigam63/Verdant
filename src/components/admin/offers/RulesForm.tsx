"use client";
import { useActionState, useState } from "react";
import { saveRules } from "@/app/admin/actions/offers";
import type { FormState } from "@/lib/validation";
import type { PricingConfig, PricingRules } from "@/lib/pricing/engine";
import { draftRules } from "@/lib/pricing/draft";
import { ChangePreview, formRecord, type PreviewContext } from "@/components/admin/pricing/ChangePreview";

type NumField = { name: string; label: string; value: number; suffix?: string; prefix?: string };

export function RulesForm({ rules, ctx }: { rules: PricingRules; ctx: PreviewContext }) {
  const [draft, setDraft] = useState<PricingConfig | null>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const r = await saveRules(prev, fd);
    if (r.ok) setDraft(null);
    return r;
  }, { ok: false });
  const val = (k: string, saved: number | boolean) => (state.ok ? undefined : state.values?.[k]) ?? String(saved);
  const checked = (k: string, saved: boolean) => (!state.ok && state.values ? state.values[k] === "on" : saved);

  const block = (title: string, help: string, enabledName: string, enabled: boolean, fields: NumField[]) => (
    <fieldset className="rounded-2xl bg-cream-50 p-4">
      <label className="flex items-start gap-3">
        <input type="checkbox" name={enabledName} defaultChecked={checked(enabledName, enabled)} className="mt-1 h-5 w-5 accent-forest-800" />
        <span>
          <span className="block font-semibold text-forest-900">{title}</span>
          <span className="text-sm text-pebble-600">{help}</span>
        </span>
      </label>
      <div className="mt-3 grid grid-cols-2 gap-3 pl-8">
        {fields.map((f) => (
          <div key={f.name}>
            <label htmlFor={`r-${f.name}`} className="label">{f.label}</label>
            <div className="relative">
              {f.prefix && <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-pebble-600">{f.prefix}</span>}
              <input id={`r-${f.name}`} name={f.name} type="number" inputMode="numeric" min={0} step={1} defaultValue={val(f.name, f.value)} className={`field ${f.prefix ? "!pl-8" : ""} ${f.suffix ? "!pr-10" : ""}`} />
              {f.suffix && <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-pebble-600">{f.suffix}</span>}
            </div>
            {state.errors?.[f.name] && <p className="mt-1 text-sm text-wood-700">{state.errors[f.name]}</p>}
          </div>
        ))}
      </div>
    </fieldset>
  );

  return (
    <form action={action} onChange={(e) => setDraft(draftRules(ctx.config, formRecord(e.currentTarget)))} className="card p-5 sm:p-6">
      <h2 className="text-2xl text-forest-900">Automatic discounts</h2>
      <p className="mt-1 text-sm text-pebble-600">
        These work on their own once switched on. If a stay qualifies for more than one discount or offer, the guest gets <strong>only the biggest one</strong>. Discounts come off the nightly price only (not the cleaning fee, extra guests or deposit).
      </p>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {block("Last-minute discount", "Fill empty nights: a discount when guests check in soon.", "lastMinuteEnabled", rules.lastMinute.enabled, [
          { name: "lastMinutePercent", label: "Discount", value: rules.lastMinute.percent, suffix: "%" },
          { name: "lastMinuteDays", label: "Check-in within (days)", value: rules.lastMinute.days },
        ])}
        {block("Long-stay discount", "Reward longer stays.", "longStayEnabled", rules.longStay.enabled, [
          { name: "longStayPercent", label: "Discount", value: rules.longStay.percent, suffix: "%" },
          { name: "longStayNights", label: "Stays of at least (nights)", value: rules.longStay.nights },
        ])}
        {block("High-demand price increase", "Raise prices when a month is nearly full. Applies to every free night in that month.", "demandEnabled", rules.demand.enabled, [
          { name: "demandPercent", label: "Increase", value: rules.demand.percent, suffix: "%" },
          { name: "demandFreeBelow", label: "When free nights are below", value: rules.demand.freeBelow, suffix: "%" },
        ])}
        <fieldset className="rounded-2xl bg-cream-50 p-4">
          <p className="font-semibold text-forest-900">Lowest price per night</p>
          <p className="text-sm text-pebble-600">Discounts and offers never take a night below this. Leave 0 for no limit.</p>
          <div className="mt-3 max-w-48">
            <label htmlFor="r-minNightPrice" className="label">Never below</label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-pebble-600">₹</span>
              <input id="r-minNightPrice" name="minNightPrice" type="number" inputMode="numeric" min={0} step={1} defaultValue={val("minNightPrice", rules.minNightPrice)} className="field !pl-8" />
            </div>
            {state.errors?.minNightPrice && <p className="mt-1 text-sm text-wood-700">{state.errors.minNightPrice}</p>}
          </div>
        </fieldset>
      </div>
      <ChangePreview
        ctx={ctx}
        draft={draft}
        sampleNights={draft?.rules?.longStay.enabled ? Math.max(2, draft.rules.longStay.nights) : 2}
        note="Long-stay discounts depend on the length of the stay, so they show in the example stay and in “Test a stay”, not in the nightly tiles."
      />
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Save discounts"}</button>
        {state.message && <p className={`text-sm ${state.ok ? "text-leaf-600" : "text-wood-700"}`}>{state.message}</p>}
      </div>
    </form>
  );
}
