"use client";
import { useActionState, useEffect, useRef, useTransition } from "react";
import { addCategory, deleteCategory, moveCategory, renameCategory } from "@/app/admin/actions/media";

type Cat = { id: number; name: string; count: number };

export function CategoryManager({ categories }: { categories: Cat[] }) {
  const [state, action, pending] = useActionState(addCategory, null);
  const [busy, start] = useTransition();
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <div className="card p-5">
      <p className="font-serif text-2xl text-forest-900">Gallery categories</p>
      <p className="mt-1 text-sm text-pebble-600">These become the tabs on the Gallery page (empty categories are hidden automatically).</p>
      <ul className={`mt-4 divide-y divide-cream-200 ${busy ? "opacity-60" : ""}`}>
        {categories.map((c, i) => (
          <li key={c.id} className="flex items-center gap-2 py-2.5">
            <div className="flex flex-col">
              <button className="px-1 text-xs text-pebble-600 disabled:opacity-30" disabled={i === 0} onClick={() => start(() => moveCategory(c.id, -1).then(() => {}))} aria-label="Move up">▲</button>
              <button className="px-1 text-xs text-pebble-600 disabled:opacity-30" disabled={i === categories.length - 1} onClick={() => start(() => moveCategory(c.id, 1).then(() => {}))} aria-label="Move down">▼</button>
            </div>
            <input
              defaultValue={c.name}
              className="field !py-2 flex-1 text-sm"
              maxLength={60}
              onBlur={(e) => e.target.value.trim() !== c.name && start(() => renameCategory(c.id, e.target.value).then(() => {}))}
              aria-label="Category name"
            />
            <span className="w-16 text-right text-xs text-pebble-600">{c.count} photo{c.count === 1 ? "" : "s"}</span>
            <button
              className="px-2 text-sm text-wood-700 hover:underline"
              onClick={() => {
                if (confirm(`Delete the category "${c.name}"? Its photos are kept but become uncategorised.`)) start(() => deleteCategory(c.id).then(() => {}));
              }}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
      <form ref={ref} action={action} className="mt-4 flex gap-2">
        <input name="name" className="field !py-2 flex-1" placeholder="New category, e.g. Kitchen" maxLength={60} aria-label="New category name" />
        <button className="btn-primary !py-2" disabled={pending}>Add</button>
      </form>
      {state && !state.ok && <p className="mt-2 text-sm text-wood-700">{state.error}</p>}
    </div>
  );
}
