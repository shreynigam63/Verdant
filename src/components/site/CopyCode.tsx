"use client";
import { useState } from "react";

/** A promo code that copies itself when tapped. */
export function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="rounded-lg border border-dashed border-forest-700 bg-cream-50 px-3 py-1 font-mono text-sm font-semibold tracking-wider text-forest-900"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          // Copying isn't allowed here; the code is still visible.
        }
      }}
      aria-label={`Promo code ${code}. Tap to copy`}
    >
      {copied ? "Copied ✓" : code}
    </button>
  );
}
