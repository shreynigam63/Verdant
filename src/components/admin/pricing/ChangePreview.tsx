"use client";
import { useMemo } from "react";
import { addDays, dayOfWeek, formatDay, type ISODate } from "@/lib/pricing/dates";
import { displayNight, quote, type PricingConfig, type Window } from "@/lib/pricing/engine";
import { compactINR, formatINR } from "@/lib/pricing/format";
import type { FormRecord } from "@/lib/pricing/draft";

/** What every before/after preview needs: the saved prices, the booked nights and the bookable range. */
export type PreviewContext = { config: PricingConfig; busy: ISODate[]; win: Window };

const DAYS = 60;

/** The current values of a form, for the draft builders. */
export function formRecord(form: HTMLFormElement): FormRecord {
  const out: FormRecord = {};
  new FormData(form).forEach((v, k) => {
    if (typeof v === "string") out[k] = v;
  });
  return out;
}

/** The first Friday from today with all the stay's nights free: a typical weekend stay. */
function sampleWeekend(busy: ReadonlySet<ISODate>, win: Window, nights: number): ISODate | null {
  for (let d = win.today, i = 0; i < 120 && addDays(d, nights - 1) <= win.lastNight; d = addDays(d, 1), i++) {
    if (dayOfWeek(d) === 5 && Array.from({ length: nights }, (_, n) => addDays(d, n)).every((x) => !busy.has(x))) return d;
  }
  return null;
}

/**
 * Shows what guests would pay over the next 60 nights if the form were saved, next to
 * what they pay now. Appears only once something would actually change.
 */
export function ChangePreview({ ctx, draft, note, sampleNights = 2 }: { ctx: PreviewContext; draft: PricingConfig | null; note?: string; sampleNights?: number }) {
  const busy = useMemo(() => new Set(ctx.busy), [ctx.busy]);
  const data = useMemo(() => {
    if (!draft) return null;
    const nights = Array.from({ length: DAYS }, (_, i) => addDays(ctx.win.today, i)).map((d) => {
      const before = displayNight(ctx.config, d, busy, ctx.win).price;
      const after = displayNight(draft, d, busy, ctx.win).price;
      return { d, before, after, booked: busy.has(d) };
    });
    const open = nights.filter((n) => !n.booked);
    const changed = open.filter((n) => n.before !== n.after).length;
    const sum = (k: "before" | "after") => open.reduce((s, n) => s + n[k], 0);
    const fri = sampleWeekend(busy, ctx.win, sampleNights);
    const stay = fri ? { checkIn: fri, checkOut: addDays(fri, sampleNights), guests: ctx.config.baseGuests } : null;
    const sb = stay ? quote(ctx.config, busy, stay, ctx.win) : null;
    const sa = stay ? quote(draft, busy, stay, ctx.win) : null;
    const sampleChanged = !!(sb?.ok && sa?.ok && sb.total !== sa.total);
    return { nights, changed, before: sum("before"), after: sum("after"), fri, sb, sa, sampleChanged };
  }, [draft, ctx, busy, sampleNights]);

  if (!data || (data.changed === 0 && !data.sampleChanged)) return null;

  return (
    <div className="mt-5 rounded-2xl border border-wood-300/60 bg-cream-50 p-4" aria-live="polite">
      <p className="font-semibold text-forest-900">Preview: what changes if you save</p>
      <p className="mt-1 text-sm text-forest-800">
        <strong>{data.changed}</strong> of the next {DAYS} nights change · {DAYS}-night total {formatINR(data.before)} → <strong>{formatINR(data.after)}</strong>
        <span className="text-pebble-600"> (open nights only)</span>
      </p>
      {data.fri && data.sb?.ok && data.sa?.ok && (
        <p className="mt-1 text-sm text-forest-800">
          A stay from {formatDay(data.fri, { weekday: true, year: false })} ({sampleNights} nights, {ctx.config.baseGuests} guests): {formatINR(data.sb.total)} → <strong>{formatINR(data.sa.total)}</strong>
        </p>
      )}
      {note && <p className="mt-1 text-xs text-pebble-600">{note}</p>}
      <div className="mt-3 grid grid-cols-5 gap-1 sm:grid-cols-10">
        {data.nights.map((n) => {
          const diff = !n.booked && n.before !== n.after;
          return (
            <div
              key={n.d}
              className={`flex h-14 flex-col items-center justify-center rounded-md text-[10px] leading-tight ${n.booked ? "bg-pebble-300/40 text-pebble-600" : diff ? (n.after > n.before ? "bg-wood-300/40" : "bg-leaf-100") : "bg-white ring-1 ring-cream-200"}`}
              title={`${formatDay(n.d)}: ${n.booked ? "booked" : diff ? `${formatINR(n.before)} → ${formatINR(n.after)}` : formatINR(n.after)}`}
            >
              <span className="font-semibold text-forest-900">{formatDay(n.d, { weekday: false, year: false })}</span>
              {n.booked ? (
                <span>booked</span>
              ) : diff ? (
                <>
                  <span className="text-pebble-600 line-through">{compactINR(n.before)}</span>
                  <span className="font-semibold text-forest-900">{compactINR(n.after)}</span>
                </>
              ) : (
                <span className="text-pebble-600">{n.after > 0 ? compactINR(n.after) : "–"}</span>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-pebble-600">Green = lower price, brown = higher price. Nothing changes on the website until you press Save.</p>
    </div>
  );
}
