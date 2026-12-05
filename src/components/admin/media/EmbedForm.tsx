"use client";
import { useActionState, useEffect, useRef } from "react";
import { addEmbed } from "@/app/admin/actions/media";

export function EmbedForm() {
  const [state, action, pending] = useActionState(addEmbed, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="card space-y-3 p-5">
      <p className="font-serif text-2xl text-forest-900">Add a YouTube or Instagram video</p>
      <p className="text-sm text-pebble-600">Paste the link from YouTube (Share → Copy link) or Instagram (⋯ → Copy link).</p>
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr_auto]">
        <input name="url" className="field" placeholder="https://www.instagram.com/reel/…" required aria-label="Video link" />
        <input name="title" className="field" placeholder="Title (optional)" maxLength={200} aria-label="Title" />
        <button className="btn-primary" disabled={pending}>{pending ? "Adding…" : "Add"}</button>
      </div>
      {state && !state.ok && <p className="text-sm text-wood-700">{state.error}</p>}
      {state?.ok && <p className="text-sm text-leaf-600">Added ✓</p>}
    </form>
  );
}
