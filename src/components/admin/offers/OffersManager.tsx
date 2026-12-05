"use client";
import Image from "next/image";
import { useActionState, useState, useTransition } from "react";
import { deleteCampaign, saveCampaign, toggleCampaign } from "@/app/admin/actions/offers";
import type { FormState } from "@/lib/validation";
import type { CampaignStatus, PricingConfig } from "@/lib/pricing/engine";
import { draftCampaign } from "@/lib/pricing/draft";
import { formatDay } from "@/lib/pricing/dates";
import { ChangePreview, formRecord, type PreviewContext } from "@/components/admin/pricing/ChangePreview";

export type AdminCampaign = {
  id: number;
  name: string;
  discountType: "PERCENT" | "AMOUNT";
  discountValue: number;
  showFrom: string;
  showUntil: string;
  stayFrom: string | null;
  stayUntil: string | null;
  promoCode: string | null;
  bannerText: string;
  bannerMediaId: number | null;
  showOnSite: boolean;
  active: boolean;
  status: CampaignStatus;
  summary: string;
  requests: number;
  confirmed: number;
};

export type PickImage = { id: number; url: string; alt: string };

const STATUS: Record<CampaignStatus, { label: string; style: string }> = {
  live: { label: "Live", style: "bg-leaf-500 text-white" },
  scheduled: { label: "Starts later", style: "bg-wood-300/60 text-wood-700" },
  ended: { label: "Ended", style: "bg-pebble-300 text-forest-800" },
  paused: { label: "Paused", style: "bg-pebble-300 text-forest-800" },
};

const short = (d: string) => formatDay(d, { weekday: false, year: true });

export function OffersManager({ campaigns, images, ctx, today }: { campaigns: AdminCampaign[]; images: PickImage[]; ctx: PreviewContext; today: string }) {
  const [editing, setEditingRaw] = useState<AdminCampaign | null>(null);
  const [draft, setDraft] = useState<PricingConfig | null>(null);
  const [type, setType] = useState<"PERCENT" | "AMOUNT">("PERCENT");
  const [busy, start] = useTransition();
  const setEditing = (k: AdminCampaign | null) => {
    setEditingRaw(k);
    setType(k?.discountType ?? "PERCENT");
    setDraft(null);
    if (k) document.getElementById("offer-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const r = await saveCampaign(prev, fd);
    if (r.ok) setEditing(null);
    return r;
  }, { ok: false });
  const v = (k: string, fallback: string | number | null | undefined) => (state.ok ? undefined : state.values?.[k]) ?? (fallback == null ? "" : String(fallback));
  const formKey = `${editing?.id ?? "new"}-${state.ok ? state.message : ""}`;
  const err = (k: string) => state.errors?.[k] && <p className="mt-1 text-sm text-wood-700">{state.errors[k]}</p>;
  const showOnSite = !state.ok && state.values ? state.values.showOnSite === "on" : (editing?.showOnSite ?? true);
  const pickedImage = v("bannerMediaId", editing?.bannerMediaId);

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-2xl text-forest-900">Offers &amp; promo codes</h2>
      <p className="mt-1 text-sm text-pebble-600">
        An offer appears on the website between its first and last day (Indian time) and disappears by itself. Without a promo code it applies automatically; with a code, guests type the code on the Availability page.
      </p>

      {campaigns.length > 0 && (
        <ul className="mt-4 space-y-3">
          {campaigns.map((k) => (
            <li key={k.id} className="rounded-2xl border border-cream-200 p-4 text-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-serif text-xl text-forest-900">{k.name}</p>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${STATUS[k.status].style}`}>{STATUS[k.status].label}</span>
                    {k.promoCode && <span className="rounded-md border border-dashed border-forest-700 px-2 py-0.5 font-mono text-xs font-semibold">{k.promoCode}</span>}
                    {!k.showOnSite && <span className="text-xs text-pebble-600">hidden from website</span>}
                  </div>
                  <p className="mt-1 font-medium text-leaf-700">{k.summary}</p>
                  <p className="text-pebble-600">
                    On the website {short(k.showFrom)} – {short(k.showUntil)} · {k.requests} booking request{k.requests === 1 ? "" : "s"}
                    {k.requests ? ` (${k.confirmed} confirmed)` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 gap-3">
                  <button className="text-leaf-600 hover:underline" onClick={() => setEditing(k)}>Edit</button>
                  <button className="text-forest-800 hover:underline disabled:opacity-50" disabled={busy} onClick={() => start(() => toggleCampaign(k.id))}>
                    {k.active ? "Pause" : "Resume"}
                  </button>
                  <button className="text-wood-700 hover:underline disabled:opacity-50" disabled={busy} onClick={() => confirm(`Delete “${k.name}”? Past booking requests keep their price.`) && start(() => deleteCampaign(k.id))}>
                    Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form
        id="offer-form"
        action={action}
        key={formKey}
        onChange={(e) => {
          const rec = formRecord(e.currentTarget);
          setType(rec.discountType === "AMOUNT" ? "AMOUNT" : "PERCENT");
          setDraft(draftCampaign(ctx.config, rec));
        }}
        className="mt-5 scroll-mt-6 space-y-4 rounded-2xl bg-cream-50 p-4"
      >
        <p className="font-semibold text-forest-900">{editing ? `Edit “${editing.name}”` : "Add an offer"}</p>
        {editing && <input type="hidden" name="id" value={editing.id} />}
        {state.message && <p className={`text-sm ${state.ok ? "text-leaf-600" : "text-wood-700"}`}>{state.message}</p>}

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <label htmlFor="o-name" className="label">Offer name (shown to guests)</label>
            <input id="o-name" name="name" className="field" defaultValue={v("name", editing?.name)} placeholder="e.g. Monsoon Escape" maxLength={60} />
            {err("name")}
          </div>
          <div>
            <label htmlFor="o-type" className="label">Discount type</label>
            <select id="o-type" name="discountType" className="field" defaultValue={v("discountType", editing?.discountType ?? "PERCENT")}>
              <option value="PERCENT">% off the nightly price</option>
              <option value="AMOUNT">₹ off the whole stay</option>
            </select>
          </div>
          <div>
            <label htmlFor="o-value" className="label">{type === "AMOUNT" ? "Amount off (₹)" : "Discount (%)"}</label>
            <input id="o-value" name="discountValue" type="number" inputMode="numeric" min={1} step={1} className="field" defaultValue={v("discountValue", editing?.discountValue)} placeholder={type === "AMOUNT" ? "e.g. 2000" : "e.g. 15"} />
            {err("discountValue")}
          </div>
          <div>
            <label htmlFor="o-code" className="label">Promo code (optional)</label>
            <input id="o-code" name="promoCode" className="field font-mono uppercase" defaultValue={v("promoCode", editing?.promoCode)} placeholder="e.g. MONSOON15" maxLength={20} autoComplete="off" />
            {err("promoCode") ?? <p className="mt-1 text-xs text-pebble-600">Leave empty to apply it to everyone automatically</p>}
          </div>
          <div>
            <label htmlFor="o-from" className="label">On the website from</label>
            <input id="o-from" name="showFrom" type="date" className="field" defaultValue={v("showFrom", editing?.showFrom ?? today)} />
            {err("showFrom")}
          </div>
          <div>
            <label htmlFor="o-until" className="label">Until (last day)</label>
            <input id="o-until" name="showUntil" type="date" className="field" defaultValue={v("showUntil", editing?.showUntil)} />
            {err("showUntil") ?? <p className="mt-1 text-xs text-pebble-600">Guests must send their request by this day</p>}
          </div>
          <div className="hidden sm:block" />
          <div>
            <label htmlFor="o-sfrom" className="label">For stays from (optional)</label>
            <input id="o-sfrom" name="stayFrom" type="date" className="field" defaultValue={v("stayFrom", editing?.stayFrom)} />
            {err("stayFrom")}
          </div>
          <div>
            <label htmlFor="o-suntil" className="label">To (last night, optional)</label>
            <input id="o-suntil" name="stayUntil" type="date" className="field" defaultValue={v("stayUntil", editing?.stayUntil)} />
            {err("stayUntil") ?? <p className="mt-1 text-xs text-pebble-600">Empty = any dates</p>}
          </div>
        </div>

        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="showOnSite" defaultChecked={showOnSite} className="mt-0.5 h-5 w-5 accent-forest-800" />
          <span>
            <span className="font-medium text-forest-900">Show on the website</span>
            <span className="block text-pebble-600">Home page banner and Offers page. Untick for a secret code you share only on Instagram or WhatsApp.</span>
          </span>
        </label>

        <div>
          <label htmlFor="o-text" className="label">Banner text (optional)</label>
          <textarea id="o-text" name="bannerText" rows={2} className="field" defaultValue={v("bannerText", editing?.bannerText)} maxLength={200} placeholder="e.g. Watch the monsoon roll over the hills from the glass room." />
          {err("bannerText")}
        </div>

        <fieldset className="min-w-0">
          <legend className="label">Banner photo (optional)</legend>
          {err("bannerMediaId")}
          <div className="flex gap-2 overflow-x-auto pb-2">
            <label className="flex h-20 w-28 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-cream-300 bg-white text-xs text-pebble-600 has-checked:ring-2 has-checked:ring-forest-800">
              <input type="radio" name="bannerMediaId" value="" defaultChecked={!pickedImage} className="sr-only" />
              No photo
            </label>
            {images.map((img) => (
              <label key={img.id} className="relative h-20 w-28 shrink-0 cursor-pointer overflow-hidden rounded-lg has-checked:ring-4 has-checked:ring-forest-800">
                <input type="radio" name="bannerMediaId" value={img.id} defaultChecked={pickedImage === String(img.id)} className="sr-only" />
                <Image src={img.url} alt={img.alt || "Villa photo"} fill sizes="112px" className="object-cover" />
              </label>
            ))}
          </div>
        </fieldset>

        <ChangePreview ctx={ctx} draft={draft} note="Shown as if this offer were live today and, for a promo code, as if every guest used it." />

        <div className="flex gap-3">
          <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : editing ? "Save changes" : "Add offer"}</button>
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
