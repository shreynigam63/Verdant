"use client";
import { useState } from "react";

export function MediaTabs({ tabs }: { tabs: { key: string; label: string; content: React.ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0].key);
  return (
    <>
      <div className="mb-6 flex gap-2 overflow-x-auto" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={active === t.key}
            onClick={() => setActive(t.key)}
            className={`rounded-full px-5 py-2 text-sm font-medium whitespace-nowrap transition ${active === t.key ? "bg-forest-800 text-cream-50" : "bg-white text-forest-800 hover:bg-cream-200"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.key} hidden={active !== t.key} className="space-y-6">
          {t.content}
        </div>
      ))}
    </>
  );
}
