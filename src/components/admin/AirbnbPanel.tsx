"use client";
import { useActionState, useState, useTransition } from "react";
import { newExportLink, saveAirbnbUrl, syncAirbnbNow } from "@/app/admin/actions/calendar";
import type { FormState } from "@/lib/validation";

type Props = { url: string; exportUrl: string; lastOk: string | null; error: string | null; count: number };

export function AirbnbPanel({ url, exportUrl, lastOk, error, count }: Props) {
  const [state, action, saving] = useActionState<FormState, FormData>(saveAirbnbUrl, { ok: false });
  const [pending, start] = useTransition();
  const [syncMsg, setSyncMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [copied, setCopied] = useState(false);

  return (
    <section className="card space-y-6 p-5 sm:p-6">
      <div>
        <h2 className="text-2xl text-forest-900">Airbnb calendar sync</h2>
        <p className="mt-1 text-sm text-pebble-600">Two links keep both calendars in step. Set each one up once (see SETUP_GUIDE.md, “Airbnb calendar”).</p>
      </div>

      <div>
        <h3 className="font-semibold text-forest-900">1. Airbnb → your website</h3>
        <p className="mt-1 text-sm text-forest-800/80">
          In Airbnb, open your listing&apos;s calendar → <em>Availability</em> → <em>Connect calendars</em> → <em>Connect to another website</em>, copy the Airbnb link and paste it here.
        </p>
        <form action={action} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            name="airbnbIcalUrl"
            defaultValue={state.values?.airbnbIcalUrl ?? url}
            placeholder="https://www.airbnb.co.in/calendar/ical/….ics?s=…"
            className="field"
            aria-label="Airbnb calendar link"
          />
          <button className="btn-primary shrink-0" disabled={saving}>
            {saving ? "Saving…" : "Save & sync"}
          </button>
        </form>
        {state.message && <p className={`mt-2 text-sm ${state.ok ? "text-leaf-600" : "text-wood-700"}`}>{state.message}</p>}
        {url && (
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <span className={error ? "text-wood-700" : "text-forest-800"}>
              {error ? `⚠ Last sync failed: ${error}` : lastOk ? `✓ Last synced ${lastOk} · ${count} stay${count === 1 ? "" : "s"} from Airbnb` : "Not synced yet"}
            </span>
            <button className="btn-outline !px-4 !py-1.5" disabled={pending} onClick={() => start(async () => setSyncMsg(await syncAirbnbNow()))}>
              {pending ? "Syncing…" : "Sync now"}
            </button>
            {syncMsg && <span className={syncMsg.ok ? "text-leaf-600" : "text-wood-700"}>{syncMsg.message}</span>}
          </div>
        )}
        <p className="mt-2 text-xs text-pebble-600">The website also checks Airbnb by itself whenever someone opens your Availability page or this calendar.</p>
      </div>

      <div>
        <h3 className="font-semibold text-forest-900">2. Your website → Airbnb</h3>
        <p className="mt-1 text-sm text-forest-800/80">
          Copy this private link. In Airbnb, open <em>Connect calendars</em> → <em>Connect to another website</em>, paste it and name it “Verdant website”. Airbnb then blocks dates you book or block here. Airbnb checks it every few hours.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input readOnly value={exportUrl} className="field font-mono !text-xs" aria-label="Your calendar link for Airbnb" onFocus={(e) => e.target.select()} />
          <button
            type="button"
            className="btn-outline shrink-0"
            onClick={async () => {
              await navigator.clipboard.writeText(exportUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
          >
            {copied ? "Copied ✓" : "Copy link"}
          </button>
        </div>
        <button
          type="button"
          className="mt-2 text-xs text-pebble-600 underline"
          onClick={() => confirm("Make a new link? The old link stops working, so you'll need to paste the new one into Airbnb.") && start(() => newExportLink())}
        >
          Make a new link (if the old one was shared by mistake)
        </button>
      </div>
    </section>
  );
}
