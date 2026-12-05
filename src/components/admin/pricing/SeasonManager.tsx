"use client";
import { useActionState, useState, useTransition } from "react";
import { deleteSeason, saveSeason } from "@/app/admin/actions/pricing";
import type { FormState } from "@/lib/validation";
import type { PricingConfig, SeasonRule } from "@/lib/pricing/engine";
import { draftSeason } from "@/lib/pricing/draft";
import { ChangePreview, formRecord, type PreviewContext } from "./ChangePreview";
import { formatDay } from "@/lib/pricing/dates";
import { formatINR } from "@/lib/pricing/format";

export function SeasonManager({ seasons, ctx }: { seasons: SeasonRule[]; ctx: PreviewContext }) {
  const [editing, setEditingRaw] = useState<SeasonRule | null>(null);
  const [draft, setDraft] = useState<PricingConfig | null>(null);
  const setEditing = (s: SeasonRule | null) => (setEditingRaw(s), setDraft(null));
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const r = await saveSeason(prev, fd);
    if (r.ok) setEditing(null);
    return r;
  }, { ok: false });
  const [deleting, start] = useTransition();
  const v = (k: string, fallback: string | number | null | undefined) => (state.ok ? undefined : state.values?.[k]) ?? (fallback == null ? "" : String(fallback));
  const formKey = `${editing?.id ?? "new"}-${state.ok ? state.message : ""}`;

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-2xl text-forest-900">Seasons</h2>
      <p className="mt-1 text-sm text-pebble-600">Date ranges with their own prices, e.g. Monsoon or Diwali week. Seasons replace the standard prices for those nights.</p>

      {seasons.length > 0 && (
        <ul className="mt-4 divide-y divide-cream-200 text-sm">
          {seasons.map((s) => (
            <li key={s.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium text-forest-900">{s.name}</p>
                <p className="text-pebble-600">
                  {formatDay(s.start)} – {formatDay(s.end)} nights · weekday {formatINR(s.weekdayPrice)} · weekend {formatINR(s.weekendPrice)}
                  {s.minNights ? ` · min ${s.minNights} nights` : ""}
                </p>
              </div>
              <div className="flex gap-3">
                <button className="text-leaf-600 hover:underline" onClick={() => setEditing(s)}>Edit</button>
                <button className="text-wood-700 hover:underline disabled:opacity-50" disabled={deleting} onClick={() => confirm(`Delete “${s.name}”?`) && start(() => deleteSeason(s.id!))}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form action={action} key={formKey} onChange={(e) => setDraft(draftSeason(ctx.config, formRecord(e.currentTarget)))} className="mt-5 space-y-4 rounded-2xl bg-cream-50 p-4">
        <p className="font-semibold text-forest-900">{editing ? `Edit “${editing.name}”` : "Add a season"}</p>
        {editing && <input type="hidden" name="id" value={editing.id} />}
        {state.message && <p className={`text-sm ${state.ok ? "text-leaf-600" : "text-wood-700"}`}>{state.message}</p>}
        <div className="grid gap-3 sm:grid-cols-3">
          <Input name="name" label="Name" defaultValue={v("name", editing?.name)} error={state.errors?.name} placeholder="e.g. Monsoon" />
          <Input name="start" label="First night" type="date" defaultValue={v("start", editing?.start)} error={state.errors?.start} />
          <Input name="end" label="Last night" type="date" defaultValue={v("end", editing?.end)} error={state.errors?.end} />
          <Input name="weekdayPrice" label="Weekday night (₹)" type="number" defaultValue={v("weekdayPrice", editing?.weekdayPrice)} error={state.errors?.weekdayPrice} />
          <Input name="weekendPrice" label="Weekend night (₹)" type="number" defaultValue={v("weekendPrice", editing?.weekendPrice)} error={state.errors?.weekendPrice} />
          <Input name="minNights" label="Minimum stay (optional)" type="number" defaultValue={v("minNights", editing?.minNights)} error={state.errors?.minNights} />
        </div>
        <ChangePreview ctx={ctx} draft={draft} />
        <div className="flex gap-3">
          <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : editing ? "Save changes" : "Add season"}</button>
          {editing && (
            <button type="button" className="btn-outline" onClick={() => setEditing(null)}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

export function Input({ name, label, type = "text", defaultValue, error, placeholder }: { name: string; label: string; type?: string; defaultValue?: string; error?: string; placeholder?: string }) {
  const id = `f-${name}`;
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} name={name} type={type} {...(type === "number" ? { min: 0, step: 1, inputMode: "numeric" as const } : {})} defaultValue={defaultValue} placeholder={placeholder} className="field" />
      {error && <p className="mt-1 text-sm text-wood-700">{error}</p>}
    </div>
  );
}
