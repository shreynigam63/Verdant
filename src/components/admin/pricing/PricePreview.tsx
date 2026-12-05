"use client";
import { useState } from "react";
import { MonthView } from "@/components/site/BookingWidget";
import { addMonths, monthStart, type ISODate } from "@/lib/pricing/dates";
import { nightRate, quote, type PricingConfig } from "@/lib/pricing/engine";
import { compactINR, formatINR } from "@/lib/pricing/format";

const KIND_STYLE = {
  weekday: "bg-white ring-1 ring-cream-300",
  weekend: "bg-leaf-100",
  season: "bg-wood-300/40",
  special: "bg-wood-500 text-white",
};

export function PricePreview({ config, today }: { config: PricingConfig; today: ISODate }) {
  const [month, setMonth] = useState(monthStart(today));
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(String(Math.min(config.baseGuests, config.maxGuests)));
  // Test stays ignore bookings, so any dates can be priced.
  const q = checkIn && checkOut ? quote(config, new Set(), { checkIn, checkOut, guests: Number(guests) }, { today, lastNight: "2100-01-01" }) : null;

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-2xl text-forest-900">Price preview</h2>
      <p className="mt-1 text-sm text-pebble-600">What guests will see for each night, using your saved prices.</p>
      <div className="mt-4 flex items-center justify-between">
        <button type="button" className="btn-outline !px-4 !py-2" onClick={() => setMonth(addMonths(month, -1))} disabled={month <= monthStart(today)} aria-label="Previous month">←</button>
        <button type="button" className="btn-outline !px-4 !py-2" onClick={() => setMonth(addMonths(month, 1))} aria-label="Next month">→</button>
      </div>
      <div className="mt-3 grid gap-6 md:grid-cols-2">
        {[month, addMonths(month, 1)].map((m, i) => (
          <MonthView
            key={m}
            month={m}
            showTitle
            className={i === 1 ? "hidden md:block" : ""}
            render={(d) => {
              const r = nightRate(config, d);
              return (
                <div className={`flex h-12 flex-col items-center justify-center rounded-lg text-xs ${d < today ? "opacity-40" : ""} ${r.price > 0 ? KIND_STYLE[r.kind] : "bg-cream-100"}`} title={`${r.label}: ${formatINR(r.price)}`}>
                  <span className="font-semibold">{Number(d.slice(8))}</span>
                  <span>{r.price > 0 ? compactINR(r.price) : "–"}</span>
                </div>
              );
            }}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-forest-800">
        {(
          [
            ["weekday", "Weekday"],
            ["weekend", "Weekend (Fri, Sat)"],
            ["season", "Season"],
            ["special", "Special date"],
          ] as const
        ).map(([k, l]) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className={`inline-block h-3.5 w-3.5 rounded ${KIND_STYLE[k]}`} /> {l}
          </span>
        ))}
      </div>

      <div className="mt-6 rounded-2xl bg-cream-50 p-4">
        <p className="font-semibold text-forest-900">Test a stay</p>
        <div className="mt-3 grid grid-cols-3 gap-3">
          <div>
            <label className="label" htmlFor="t-in">Check-in</label>
            <input id="t-in" type="date" className="field" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="t-out">Check-out</label>
            <input id="t-out" type="date" className="field" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="t-g">Guests</label>
            <select id="t-g" className="field" value={guests} onChange={(e) => setGuests(e.target.value)}>
              {Array.from({ length: config.maxGuests }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>
        {q && !q.ok && <p className="mt-3 text-sm text-wood-700">{q.error}</p>}
        {q?.ok && (
          <ul className="mt-3 space-y-1 text-sm">
            {q.lines.map((l) => (
              <li key={l.label} className="flex justify-between gap-4">
                <span>
                  {l.label} <span className="text-pebble-600">({l.detail})</span>
                </span>
                <span>{formatINR(l.amount)}</span>
              </li>
            ))}
            <li className="flex justify-between border-t border-cream-200 pt-2 font-semibold">
              <span>Total</span>
              <span>{formatINR(q.total)}</span>
            </li>
            {q.securityDeposit > 0 && <li className="text-pebble-600">+ refundable deposit {formatINR(q.securityDeposit)}</li>}
          </ul>
        )}
      </div>
    </section>
  );
}
