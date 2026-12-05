"use client";
import { useActionState } from "react";
import { saveSettings, type SettingsFormState } from "@/app/admin/actions/settings";
import type { Settings } from "@/lib/settings";

type FieldDef = { name: keyof Settings; label: string; hint?: string; type?: "text" | "textarea" | "number" | "email" | "url"; rows?: number };

const GROUPS: { title: string; fields: FieldDef[] }[] = [
  {
    title: "About the villa",
    fields: [
      { name: "villaName", label: "Villa name" },
      { name: "tagline", label: "Tagline", hint: "Shown under the name on the Home page" },
      { name: "intro", label: "Introduction", type: "textarea", rows: 5 },
      { name: "maxGuests", label: "Maximum guests", type: "number" },
      { name: "bedrooms", label: "Bedrooms", type: "number" },
      { name: "amenities", label: "Amenities", type: "textarea", rows: 7, hint: "One per line" },
    ],
  },
  {
    title: "Contact",
    fields: [
      { name: "whatsappNumber", label: "WhatsApp number", hint: "With country code, digits only, e.g. 919967984948" },
      { name: "phoneDisplay", label: "Phone number as shown on the site", hint: "e.g. +91 99679 84948" },
      { name: "email", label: "Email", type: "email" },
      { name: "instagramUrl", label: "Instagram link", type: "url" },
    ],
  },
  {
    title: "Location",
    fields: [
      { name: "address", label: "Address", type: "textarea", rows: 2 },
      { name: "mapsUrl", label: "Google Maps link", type: "url" },
      { name: "mapsQuery", label: "Map search text", hint: "What the embedded map searches for, usually the address" },
      { name: "googleReviewsUrl", label: "Google reviews link", type: "url", hint: "Used for the “See all reviews on Google” button" },
    ],
  },
  {
    title: "Stay details",
    fields: [
      { name: "checkInTime", label: "Check-in time", hint: "e.g. 1:00 PM (leave blank to hide)" },
      { name: "checkOutTime", label: "Check-out time", hint: "e.g. 11:00 AM (leave blank to hide)" },
      { name: "houseRules", label: "House rules", type: "textarea", rows: 6, hint: "Leave blank to hide" },
    ],
  },
  {
    title: "Search engines (SEO)",
    fields: [{ name: "seoDescription", label: "Google description", type: "textarea", rows: 3, hint: "About 150 characters. Shown under your link in Google results." }],
  },
];

export function SettingsForm({ settings }: { settings: Settings }) {
  const [state, action, pending] = useActionState<SettingsFormState, FormData>(saveSettings, { ok: false });

  return (
    <form action={action} className="space-y-6">
      {GROUPS.map((g) => (
        <section key={g.title} className="card space-y-4 p-6">
          <h2 className="text-2xl text-forest-900">{g.title}</h2>
          {g.fields.map((f) => {
            const raw = settings[f.name];
            const value = state.values?.[f.name] ?? (Array.isArray(raw) ? raw.join("\n") : String(raw ?? ""));
            const err = state.errors?.[f.name];
            return (
              <div key={f.name}>
                <label htmlFor={f.name} className="label">{f.label}</label>
                {f.type === "textarea" ? (
                  <textarea id={f.name} name={f.name} rows={f.rows ?? 3} defaultValue={value} className="field" />
                ) : (
                  <input id={f.name} name={f.name} type={f.type ?? "text"} defaultValue={value} className="field" />
                )}
                {f.hint && !err && <p className="mt-1 text-xs text-pebble-600">{f.hint}</p>}
                {err && <p className="mt-1 text-sm text-wood-700">{err}</p>}
              </div>
            );
          })}
        </section>
      ))}

      <div className="sticky bottom-4 flex items-center gap-4 rounded-2xl bg-white/95 p-4 shadow-lg backdrop-blur">
        <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
        {state.message && <p className={`text-sm ${state.ok ? "text-leaf-600" : "text-wood-700"}`}>{state.message}</p>}
      </div>
    </form>
  );
}
