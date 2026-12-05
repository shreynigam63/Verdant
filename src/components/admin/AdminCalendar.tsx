"use client";
import { useActionState, useState } from "react";
import { addBlock } from "@/app/admin/actions/calendar";
import { MonthView } from "@/components/site/BookingWidget";
import type { FormState } from "@/lib/validation";
import { addDays, addMonths, formatDay, monthStart, type ISODate } from "@/lib/pricing/dates";

export type AdminBlock = { id: number; source: "DIRECT" | "AIRBNB"; kind: "BOOKED" | "BLOCKED"; start: ISODate; end: ISODate; guestName: string; note: string };

const STYLE = {
  DIRECT_BOOKED: "bg-forest-800 text-cream-50",
  AIRBNB_BOOKED: "bg-wood-500 text-white",
  BLOCKED: "bg-pebble-300 text-forest-900",
};
const styleFor = (b: AdminBlock) => (b.kind === "BLOCKED" ? STYLE.BLOCKED : b.source === "AIRBNB" ? STYLE.AIRBNB_BOOKED : STYLE.DIRECT_BOOKED);

export function AdminCalendar({ blocks, today }: { blocks: AdminBlock[]; today: ISODate }) {
  const [month, setMonth] = useState(monthStart(today));
  const [start, setStart] = useState<ISODate | "">("");
  const [end, setEnd] = useState<ISODate | "">("");
  const [shown, setShown] = useState<AdminBlock | null>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(addBlock, { ok: false });

  // Clear the picked dates after a successful save.
  const [lastState, setLastState] = useState(state);
  if (state !== lastState) {
    setLastState(state);
    if (state.ok) {
      setStart("");
      setEnd("");
      setShown(null);
    }
  }

  const blockOn = (d: ISODate) => blocks.find((b) => b.start <= d && d < b.end);

  function pick(d: ISODate) {
    const b = blockOn(d);
    setShown(b ?? null);
    if (b && !(start && !end && d > start)) return; // tapping a taken night shows its details
    if (!start || end || d <= start) {
      setStart(d);
      setEnd("");
    } else {
      setEnd(d);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr] xl:items-start">
      <section className="card p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <button type="button" className="btn-outline !px-4 !py-2" onClick={() => setMonth(addMonths(month, -1))} aria-label="Previous month">
            ←
          </button>
          <button type="button" className="text-sm text-leaf-600 hover:underline" onClick={() => setMonth(monthStart(today))}>
            Today
          </button>
          <button type="button" className="btn-outline !px-4 !py-2" onClick={() => setMonth(addMonths(month, 1))} aria-label="Next month">
            →
          </button>
        </div>
        <div className="grid gap-8 md:grid-cols-2">
          {[month, addMonths(month, 1)].map((m, i) => (
            <MonthView
              key={m}
              month={m}
              showTitle
              className={i === 1 ? "hidden md:block" : ""}
              render={(d) => {
                const b = blockOn(d);
                const sel = d === start || d === end || (start && end && d > start && d < end);
                return (
                  <button
                    type="button"
                    onClick={() => pick(d)}
                    title={b ? `${b.guestName || b.note || b.kind}` : undefined}
                    className={[
                      "relative h-12 w-full rounded-lg text-sm transition sm:h-14",
                      b ? styleFor(b) : "hover:bg-cream-100",
                      d < today ? "opacity-45" : "",
                      sel ? "ring-2 ring-leaf-500 ring-offset-1" : "",
                      d === today ? "font-bold underline" : "",
                    ].join(" ")}
                  >
                    {Number(d.slice(8))}
                    {b && b.start === d && <span className="absolute inset-x-0 bottom-0.5 truncate px-1 text-[9px] leading-tight">{b.source === "AIRBNB" ? "Airbnb" : b.guestName || (b.kind === "BLOCKED" ? "Blocked" : "Booked")}</span>}
                  </button>
                );
              }}
            />
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-forest-800">
          <Legend className={STYLE.DIRECT_BOOKED} label="Booked with you" />
          <Legend className={STYLE.AIRBNB_BOOKED} label="Booked on Airbnb" />
          <Legend className={STYLE.BLOCKED} label="Blocked (not available)" />
          <Legend className="bg-white ring-1 ring-cream-300" label="Available" />
        </div>

        {shown && (
          <div className="mt-5 rounded-xl bg-cream-50 p-4 text-sm">
            <p className="font-semibold text-forest-900">
              {shown.source === "AIRBNB" ? (shown.kind === "BOOKED" ? "Airbnb booking" : "Blocked on Airbnb") : shown.kind === "BOOKED" ? "Booking" : "Blocked dates"}
              {shown.guestName && `: ${shown.guestName}`}
            </p>
            <p className="mt-1 text-forest-800">
              Check-in {formatDay(shown.start)} → check-out {formatDay(shown.end)}
            </p>
            {shown.note && <p className="mt-1 text-pebble-600">{shown.note}</p>}
            {shown.source === "AIRBNB" && <p className="mt-1 text-pebble-600">To change this, edit it on Airbnb. It updates here automatically.</p>}
          </div>
        )}
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="text-2xl text-forest-900">Mark dates</h2>
        <p className="mt-1 text-sm text-pebble-600">Tap the check-in day, then the check-out day on the calendar, or type the dates below.</p>
        <form action={action} className="mt-4 space-y-4">
          {state.message && <p className={`rounded-xl px-4 py-3 text-sm ${state.ok ? "bg-leaf-100 text-forest-800" : "bg-wood-300/25 text-wood-700"}`}>{state.message}</p>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="start" className="label">Check-in</label>
              <input id="start" name="start" type="date" className="field" value={start} onChange={(e) => setStart(e.target.value)} required />
              {state.errors?.start && <p className="mt-1 text-sm text-wood-700">{state.errors.start}</p>}
            </div>
            <div>
              <label htmlFor="end" className="label">Check-out</label>
              <input id="end" name="end" type="date" className="field" value={end} min={start ? addDays(start, 1) : undefined} onChange={(e) => setEnd(e.target.value)} required />
              {state.errors?.end && <p className="mt-1 text-sm text-wood-700">{state.errors.end}</p>}
            </div>
          </div>
          <fieldset>
            <legend className="label">What is it?</legend>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <label className="flex items-center gap-2 rounded-xl border border-cream-300 p-3">
                <input type="radio" name="kind" value="BOOKED" defaultChecked className="accent-forest-800" /> A booking (phone, WhatsApp…)
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-cream-300 p-3">
                <input type="radio" name="kind" value="BLOCKED" className="accent-forest-800" /> Blocked (not available)
              </label>
            </div>
          </fieldset>
          <div>
            <label htmlFor="guestName" className="label">Guest name (optional)</label>
            <input id="guestName" name="guestName" className="field" maxLength={100} defaultValue={state.ok ? "" : state.values?.guestName} key={`g${String(state.ok)}${state.message}`} />
          </div>
          <div>
            <label htmlFor="note" className="label">Note (optional, only you see it)</label>
            <input id="note" name="note" className="field" maxLength={500} placeholder="e.g. Paid ₹20,000 advance" defaultValue={state.ok ? "" : state.values?.note} key={`n${String(state.ok)}${state.message}`} />
          </div>
          <button className="btn-primary w-full" disabled={pending}>
            {pending ? "Saving…" : "Save dates"}
          </button>
        </form>
      </section>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`inline-block h-3.5 w-3.5 rounded ${className}`} /> {label}
    </span>
  );
}
