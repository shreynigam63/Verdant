"use client";
import Link from "next/link";
import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { checkPromoCode, submitBookingRequest } from "@/app/(site)/availability/actions";
import type { FormState } from "@/lib/validation";
import { addDays, addMonths, formatDay, formatMonth, monthCells, monthStart, WEEKDAY_LABELS, type ISODate } from "@/lib/pricing/dates";
import { displayNight, minNightsFor, nightRate, quote, type CampaignRule, type PricingConfig, type Quote } from "@/lib/pricing/engine";
import { compactINR, formatINR, formatSignedINR } from "@/lib/pricing/format";
import { formatDateIN, whatsappLink } from "@/lib/whatsapp-link";
import { Field } from "./EnquiryForm";
import { CheckIcon, WhatsAppIcon } from "./icons";

type Props = {
  config: PricingConfig;
  busy: ISODate[];
  win: { today: ISODate; lastNight: ISODate };
  villaName: string;
  whatsappNumber: string;
  initialCode?: string;
};

const initial: FormState = { ok: false };

export function BookingWidget({ config, busy, win, villaName, whatsappNumber, initialCode = "" }: Props) {
  const busySet = useMemo(() => new Set(busy), [busy]);
  const [month, setMonth] = useState(monthStart(win.today));
  const [checkIn, setCheckIn] = useState<ISODate | "">("");
  const [checkOut, setCheckOut] = useState<ISODate | "">("");
  const [guests, setGuests] = useState("");
  const [hint, setHint] = useState("");
  const [state, action, pending] = useActionState(submitBookingRequest, initial);
  const [promo, setPromo] = useState<CampaignRule | null>(null);
  const [promoInput, setPromoInput] = useState(initialCode);
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [checkingPromo, startPromo] = useTransition();

  function applyPromo(code: string) {
    startPromo(async () => {
      const r = await checkPromoCode(code);
      setPromo(r.ok ? r.rule : null);
      setPromoMsg({ ok: r.ok, text: r.message });
    });
  }
  // A link like /availability?code=MONSOON15 applies the code straight away.
  useEffect(() => {
    if (initialCode) applyPromo(initialCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const firstMonth = monthStart(win.today);
  const lastMonth = monthStart(addDays(win.lastNight, 1));

  /** Can a stay start on this night? */
  const nightOpen = (d: ISODate) => d >= win.today && d <= win.lastNight && !busySet.has(d) && nightRate(config, d).price > 0;

  // While choosing check-out: the first taken night after check-in is the last possible check-out day.
  const checkoutLimit = useMemo(() => {
    if (!checkIn || checkOut) return null;
    for (let d = checkIn; d <= addDays(win.lastNight, 1); d = addDays(d, 1)) {
      if (!nightOpen(d)) return d;
    }
    return addDays(win.lastNight, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkIn, checkOut, busySet, config, win]);

  function pick(d: ISODate) {
    setHint("");
    if (!checkIn || checkOut) {
      if (!nightOpen(d)) return setHint("That night isn't available. Please pick another check-in date.");
      setCheckIn(d);
      setCheckOut("");
      return;
    }
    if (d <= checkIn) {
      if (nightOpen(d)) setCheckIn(d);
      return;
    }
    if (checkoutLimit && d <= checkoutLimit) {
      setCheckOut(d);
      return;
    }
    if (nightOpen(d)) {
      setCheckIn(d);
      setHint("Some nights in between are booked, so we started a new stay from this date.");
    }
  }

  const q = checkIn && checkOut ? quote(config, busySet, { checkIn, checkOut, guests: Number(guests) || 1 }, win, { promo }) : null;
  const ready = q?.ok && Number(guests) > 0;
  // If the server said prices changed for this exact stay, send its new total next time.
  const stayKey = q?.ok ? [q.checkIn, q.checkOut, q.guests, promo?.code ?? ""].join("|") : "";
  const serverTotal = state.errors?.expectedTotal?.startsWith(`${stayKey}|`) ? state.errors.expectedTotal.slice(stayKey.length + 1) : null;
  const longStay = config.rules?.longStay;

  const waText = [
    `Hi! I'd like to book ${villaName}.`,
    checkIn && checkOut ? `Dates: ${formatDateIN(checkIn)} to ${formatDateIN(checkOut)}` : "",
    guests ? `Guests: ${guests}` : "",
    q?.ok && guests ? `Quoted total: ${formatINR(q.total)}` : "",
    promo?.code ? `Promo code: ${promo.code}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  if (state.ok) {
    return (
      <div className="card mx-auto flex max-w-xl flex-col items-center gap-4 p-10 text-center" role="status">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-leaf-100 text-leaf-600">
          <CheckIcon className="h-7 w-7" />
        </span>
        <h2 className="text-3xl text-forest-900">Request sent</h2>
        <p className="text-forest-800/80">{state.message}</p>
        {q?.ok && (
          <p className="text-sm text-forest-800">
            {formatDay(q.checkIn)} → {formatDay(q.checkOut)} · {q.nights} night{q.nights === 1 ? "" : "s"} · {guests} guests · <strong>{formatINR(q.total)}</strong>
          </p>
        )}
        <a href={whatsappLink(whatsappNumber, waText)} className="btn-whatsapp mt-2" data-track="whatsapp">
          <WhatsAppIcon /> Need a faster reply? WhatsApp us
        </a>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.45fr_1fr] lg:items-start">
      {/* Calendar */}
      <div className="card p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <button type="button" className="btn-outline !px-4 !py-2" onClick={() => setMonth(addMonths(month, -1))} disabled={month <= firstMonth} aria-label="Previous month">
            ←
          </button>
          <p className="text-center text-sm text-forest-800" aria-live="polite">
            {!checkIn || checkOut ? "Tap your check-in date" : "Now tap your check-out date"}
          </p>
          <button type="button" className="btn-outline !px-4 !py-2" onClick={() => setMonth(addMonths(month, 1))} disabled={month >= lastMonth} aria-label="Next month">
            →
          </button>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {[month, addMonths(month, 1)].map((m, i) => (
            <MonthView
              key={m}
              month={m}
              className={i === 1 ? "hidden md:block" : ""}
              showTitle
              render={(d) => {
                const out = d < win.today || d > addDays(win.lastNight, 1);
                const taken = busySet.has(d);
                const rate = displayNight(config, d, busySet, win, promo);
                const isStart = d === checkIn;
                const isEnd = d === checkOut;
                const inRange = checkIn && checkOut && d > checkIn && d < checkOut;
                const choosingEnd = !!checkIn && !checkOut;
                const canEnd = choosingEnd && d > checkIn && !!checkoutLimit && d <= checkoutLimit;
                const selectable = !out && (canEnd || nightOpen(d));
                const showPrice = !out && !taken && rate.price > 0 && d <= win.lastNight;
                return (
                  <button
                    type="button"
                    disabled={!selectable}
                    onClick={() => pick(d)}
                    aria-pressed={isStart || isEnd}
                    aria-label={`${formatDay(d)}${taken ? ", booked" : showPrice ? `, ${formatINR(rate.price)} per night${rate.deal ? `, was ${formatINR(rate.full)}` : ""}` : ""}`}
                    className={[
                      "flex h-14 w-full flex-col items-center justify-center rounded-lg text-sm transition sm:h-16",
                      isStart || isEnd ? "bg-forest-800 text-cream-50" : inRange ? "bg-leaf-100 text-forest-900" : "",
                      !isStart && !isEnd && !inRange && selectable ? "hover:bg-cream-100" : "",
                      !selectable && !isStart && !isEnd ? "cursor-default" : "",
                      out ? "text-pebble-300" : taken && !canEnd && !isEnd ? "text-pebble-400 line-through decoration-pebble-400" : "",
                    ].join(" ")}
                  >
                    <span className="font-semibold">{Number(d.slice(8))}</span>
                    {showPrice && rate.deal && (
                      <span className={`text-[9px] leading-none line-through sm:text-[10px] ${isStart || isEnd ? "text-cream-200" : "text-pebble-400"}`}>{compactINR(rate.full)}</span>
                    )}
                    {showPrice && (
                      <span
                        className={`text-[10px] leading-tight sm:text-xs ${isStart || isEnd ? "text-cream-100" : rate.deal ? "font-semibold text-leaf-700" : rate.kind === "special" ? "text-wood-700" : "text-leaf-600"}`}
                      >
                        {compactINR(rate.price)}
                      </span>
                    )}
                  </button>
                );
              }}
            />
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-pebble-600">
          <span className="flex items-center gap-1.5">
            <span className="font-semibold text-leaf-600">₹</span> Price per night for the whole villa
          </span>
          <span className="flex items-center gap-1.5">
            <span className="text-pebble-400 line-through">12</span> Booked
          </span>
          <span>Fri &amp; Sat nights are weekend rates</span>
          {config.campaigns?.length || config.rules?.lastMinute.enabled || promo ? (
            <span className="flex items-center gap-1.5">
              <span className="text-pebble-400 line-through">₹9k</span> <span className="font-semibold text-leaf-700">₹8k</span> Offer price
            </span>
          ) : null}
        </div>
        {longStay?.enabled && longStay.percent > 0 && (
          <p className="mt-3 rounded-xl bg-leaf-100/70 px-4 py-2.5 text-sm text-forest-800">
            Stay {longStay.nights} nights or more and save {longStay.percent}%.
          </p>
        )}
      </div>

      {/* Stay summary, quote and request form */}
      <div className="space-y-5 lg:sticky lg:top-28">
        <div className="card p-5 sm:p-6">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-cream-50 p-3">
              <p className="text-xs uppercase tracking-wider text-pebble-600">Check-in</p>
              <p className="mt-1 font-semibold text-forest-900">{checkIn ? formatDay(checkIn) : "Pick a date"}</p>
            </div>
            <div className="rounded-xl bg-cream-50 p-3">
              <p className="text-xs uppercase tracking-wider text-pebble-600">Check-out</p>
              <p className="mt-1 font-semibold text-forest-900">{checkOut ? formatDay(checkOut) : checkIn ? "Pick a date" : "–"}</p>
            </div>
          </div>
          {checkIn && !checkOut && <p className="mt-3 text-sm text-forest-800">Now pick your check-out date. Minimum stay from this date: {minNightsFor(config, checkIn)} night{minNightsFor(config, checkIn) === 1 ? "" : "s"}.</p>}
          {hint && <p className="mt-3 text-sm text-wood-700">{hint}</p>}

          <div className="mt-4">
            <label htmlFor="guests-pick" className="label">Guests</label>
            <select id="guests-pick" className="field" value={guests} onChange={(e) => setGuests(e.target.value)}>
              <option value="">How many guests?</option>
              {Array.from({ length: config.maxGuests }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "guest" : "guests"}
                </option>
              ))}
            </select>
            {config.extraGuestPrice > 0 && config.baseGuests < config.maxGuests && (
              <p className="mt-1 text-xs text-pebble-600">
                Price includes up to {config.baseGuests} guests. Extra guests: {formatINR(config.extraGuestPrice)} each per night.
              </p>
            )}
          </div>

          <PromoBox
            value={promoInput}
            onChange={setPromoInput}
            onApply={() => applyPromo(promoInput)}
            onRemove={() => (setPromo(null), setPromoInput(""), setPromoMsg(null))}
            applied={promo}
            message={promoMsg}
            pending={checkingPromo}
          />

          {q && !q.ok && <p className="mt-4 rounded-xl bg-wood-300/25 px-4 py-3 text-sm text-wood-700">{q.error}</p>}
          {q?.ok && <QuoteView q={q} guestsChosen={Number(guests) > 0} />}

          {(checkIn || checkOut) && (
            <button type="button" className="mt-3 text-sm text-pebble-600 underline" onClick={() => (setCheckIn(""), setCheckOut(""), setHint(""))}>
              Clear dates
            </button>
          )}
        </div>

        {ready && (
          <form action={action} className="card space-y-4 p-5 sm:p-6" noValidate>
            <h2 className="text-2xl text-forest-900">Request to book</h2>
            <p className="text-sm text-forest-800/75">No payment now. We&apos;ll confirm your dates on WhatsApp or by phone and share how to pay.</p>
            {state.message && !state.ok && (
              <p className="rounded-xl bg-wood-300/25 px-4 py-3 text-sm text-wood-700" role="alert">
                {state.message}
              </p>
            )}
            <div className="hidden" aria-hidden="true">
              <label>
                Website <input type="text" name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            <input type="hidden" name="checkIn" value={checkIn} />
            <input type="hidden" name="checkOut" value={checkOut} />
            <input type="hidden" name="guests" value={guests} />
            <input type="hidden" name="promoCode" value={promo?.code ?? ""} />
            <input type="hidden" name="expectedTotal" value={serverTotal ?? (q?.ok ? q.total : "")} />
            <Field label="Your name" name="name" error={state.errors?.name}>
              <input id="name" name="name" defaultValue={state.values?.name} className="field" autoComplete="name" required maxLength={100} />
            </Field>
            <Field label="Phone / WhatsApp" name="phone" error={state.errors?.phone}>
              <input id="phone" name="phone" defaultValue={state.values?.phone} type="tel" inputMode="tel" className="field" autoComplete="tel" placeholder="+91" required />
            </Field>
            <Field label="Email (optional)" name="email" error={state.errors?.email}>
              <input id="email" name="email" defaultValue={state.values?.email} type="email" inputMode="email" className="field" autoComplete="email" />
            </Field>
            <Field label="Message (optional)" name="message" error={state.errors?.message}>
              <textarea id="message" name="message" defaultValue={state.values?.message} rows={3} className="field" maxLength={2000} placeholder="Occasion, arrival time, questions…" />
            </Field>
            <div>
              <label className="flex items-start gap-3 text-sm text-forest-800/85">
                <input type="checkbox" name="consent" defaultChecked={state.values?.consent === "on"} className="mt-1 h-4 w-4 accent-forest-800" required />
                <span>
                  I agree that {villaName} may contact me about this request by phone, WhatsApp or email. See our{" "}
                  <Link href="/privacy" className="underline">
                    privacy policy
                  </Link>
                  .
                </span>
              </label>
              {state.errors?.consent && <p className="mt-1.5 text-sm text-wood-700">{state.errors.consent}</p>}
            </div>
            <button type="submit" className="btn-primary w-full !py-4 text-base" disabled={pending}>
              {pending ? "Sending…" : "Send booking request"}
            </button>
          </form>
        )}

        <a href={whatsappLink(whatsappNumber, waText)} className="btn-whatsapp w-full !py-4 text-base" data-track="whatsapp">
          <WhatsAppIcon /> {checkIn ? "Ask about these dates on WhatsApp" : "Ask us on WhatsApp"}
        </a>
      </div>
    </div>
  );
}

function QuoteView({ q, guestsChosen }: { q: Quote; guestsChosen: boolean }) {
  return (
    <div className="mt-5 border-t border-cream-200 pt-4">
      <p className="text-sm text-pebble-600">
        {q.nights} night{q.nights === 1 ? "" : "s"}
        {guestsChosen ? ` · ${q.guests} guest${q.guests === 1 ? "" : "s"}` : ""}
      </p>
      <ul className="mt-3 space-y-2 text-sm">
        {q.lines.map((l) => (
          <li key={l.label} className="flex justify-between gap-4">
            <span className="text-forest-800">
              {l.label}
              <span className="block text-xs text-pebble-600">{l.detail}</span>
            </span>
            <span className={`font-medium ${l.amount < 0 ? "text-leaf-700" : "text-forest-900"}`}>{formatSignedINR(l.amount)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex items-baseline justify-between border-t border-cream-200 pt-3 text-lg font-semibold text-forest-900">
        <span>Total</span>
        <span>
          {q.discount && <span className="mr-2 text-sm font-normal text-pebble-400 line-through">{formatINR(q.totalBeforeDiscount)}</span>}
          {formatINR(q.total)}
        </span>
      </p>
      {q.discount && <p className="mt-1 text-right text-sm font-medium text-leaf-700">You save {formatINR(q.discount.amount)}</p>}
      {q.securityDeposit > 0 && (
        <p className="mt-2 text-xs text-pebble-600">Plus a refundable security deposit of {formatINR(q.securityDeposit)}, returned after check-out.</p>
      )}
      {!guestsChosen && <p className="mt-2 text-sm text-wood-700">Choose the number of guests to send a request.</p>}
    </div>
  );
}

function PromoBox(p: {
  value: string;
  onChange: (v: string) => void;
  onApply: () => void;
  onRemove: () => void;
  applied: CampaignRule | null;
  message: { ok: boolean; text: string } | null;
  pending: boolean;
}) {
  const [open, setOpen] = useState(!!p.value);
  if (p.applied) {
    return (
      <div className="mt-4 flex items-start justify-between gap-3 rounded-xl bg-leaf-100/70 px-4 py-3 text-sm text-forest-800" role="status">
        <span>
          <CheckIcon className="mr-1 inline h-4 w-4 text-leaf-600" /> {p.message?.text}
        </span>
        <button type="button" className="shrink-0 text-pebble-600 underline" onClick={p.onRemove}>
          Remove
        </button>
      </div>
    );
  }
  if (!open) {
    return (
      <button type="button" className="mt-4 text-sm text-leaf-700 underline" onClick={() => setOpen(true)}>
        Have a promo code?
      </button>
    );
  }
  return (
    <div className="mt-4">
      <label htmlFor="promo" className="label">Promo code</label>
      <div className="flex gap-2">
        <input
          id="promo"
          className="field uppercase"
          value={p.value}
          onChange={(e) => p.onChange(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), p.onApply())}
          autoComplete="off"
          maxLength={20}
        />
        <button type="button" className="btn-outline shrink-0 !px-4" onClick={p.onApply} disabled={p.pending || !p.value.trim()}>
          {p.pending ? "Checking…" : "Apply"}
        </button>
      </div>
      {p.message && !p.message.ok && <p className="mt-1.5 text-sm text-wood-700">{p.message.text}</p>}
    </div>
  );
}

/** One month of days, with a custom renderer for each day. Shared with the dashboard. */
export function MonthView({ month, render, className = "", showTitle = false }: { month: ISODate; render: (d: ISODate) => React.ReactNode; className?: string; showTitle?: boolean }) {
  return (
    <div className={className}>
      {showTitle && <p className="mb-2 text-center font-serif text-xl text-forest-900">{formatMonth(month)}</p>}
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAY_LABELS.map((w) => (
          <span key={w} className={`pb-1 text-[11px] font-semibold uppercase tracking-wider ${w === "Fri" || w === "Sat" ? "text-wood-700" : "text-pebble-600"}`}>
            {w}
          </span>
        ))}
        {monthCells(month).map((d, i) => (d ? <div key={d}>{render(d)}</div> : <span key={`e${i}`} />))}
      </div>
    </div>
  );
}
