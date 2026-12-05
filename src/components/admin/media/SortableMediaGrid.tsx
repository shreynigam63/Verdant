"use client";
import Image from "next/image";
import { useState, useTransition } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { deleteMedia, reorderMedia, toggleHero, updateMedia } from "@/app/admin/actions/media";
import { videoPosterUrl } from "@/lib/cloudinary-url";
import { youtubeThumb } from "@/lib/embeds";

export type AdminMedia = {
  id: number;
  kind: "IMAGE" | "VIDEO" | "EMBED";
  url: string;
  title: string;
  alt: string;
  categoryId: number | null;
  isHero: boolean;
  embedProvider: "YOUTUBE" | "INSTAGRAM" | null;
  embedId: string | null;
};

export function SortableMediaGrid({ items, categories, showCategory }: { items: AdminMedia[]; categories: { id: number; name: string }[]; showCategory: boolean }) {
  const [order, setOrder] = useState(items);
  const [error, setError] = useState("");
  const [, start] = useTransition();
  // When the server sends a fresh list (after upload/delete), show it.
  const [prevItems, setPrevItems] = useState(items);
  if (items !== prevItems) {
    setPrevItems(items);
    setOrder(items);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = order.findIndex((i) => i.id === active.id);
    const to = order.findIndex((i) => i.id === over.id);
    const next = arrayMove(order, from, to);
    setOrder(next);
    start(async () => {
      const r = await reorderMedia(next.map((i) => i.id));
      if (!r.ok) setError(r.error);
    });
  }

  if (order.length === 0) return <p className="card p-8 text-center text-sm text-pebble-600">Nothing here yet.</p>;

  return (
    <>
      {error && <p className="mb-3 rounded-xl bg-wood-300/25 px-4 py-2 text-sm text-wood-700">{error}</p>}
      <p className="mb-3 text-xs text-pebble-600">Drag the ⠿ handle to change the order shown on the website.</p>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={order.map((i) => i.id)} strategy={rectSortingStrategy}>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {order.map((item) => (
              <SortableCard key={item.id} item={item} categories={categories} showCategory={showCategory} onError={setError} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
    </>
  );
}

function thumbFor(item: AdminMedia): string | null {
  if (item.kind === "IMAGE") return item.url;
  if (item.kind === "VIDEO") return videoPosterUrl(item.url, 640);
  if (item.embedProvider === "YOUTUBE" && item.embedId) return youtubeThumb(item.embedId);
  return null;
}

function SortableCard({
  item,
  categories,
  showCategory,
  onError,
}: {
  item: AdminMedia;
  categories: { id: number; name: string }[];
  showCategory: boolean;
  onError: (s: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const [pending, start] = useTransition();
  const thumb = thumbFor(item);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const r = await fn();
      if (!r.ok && r.error) onError(r.error);
    });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`card overflow-hidden ${isDragging ? "z-10 opacity-80 shadow-xl" : ""} ${pending ? "opacity-60" : ""}`}
    >
      <div className="relative aspect-[4/3] bg-cream-200">
        {thumb ? (
          item.kind === "IMAGE" ? (
            <Image src={thumb} alt={item.alt || ""} fill sizes="(min-width: 1280px) 25vw, (min-width: 640px) 45vw, 90vw" className="object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumb} alt="" className="h-full w-full object-cover" loading="lazy" />
          )
        ) : (
          <div className="leaf-pattern flex h-full items-center justify-center text-sm text-cream-50">Instagram reel</div>
        )}
        <button
          {...attributes}
          {...listeners}
          className="absolute top-2 left-2 cursor-grab touch-none rounded-lg bg-white/90 px-2.5 py-1.5 text-lg leading-none text-forest-900 shadow active:cursor-grabbing"
          aria-label="Drag to reorder"
        >
          ⠿
        </button>
        {item.kind !== "IMAGE" && (
          <span className="absolute top-2 right-2 rounded-full bg-forest-900/80 px-2.5 py-1 text-xs text-cream-50">
            {item.kind === "VIDEO" ? "Video" : item.embedProvider === "YOUTUBE" ? "YouTube" : "Instagram"}
          </span>
        )}
        {item.isHero && <span className="absolute bottom-2 left-2 rounded-full bg-wood-500 px-2.5 py-1 text-xs font-bold text-white">★ Home page hero</span>}
      </div>

      <div className="space-y-3 p-4">
        {showCategory && (
          <select
            className="field !py-2 text-sm"
            defaultValue={item.categoryId ?? ""}
            onChange={(e) => run(() => updateMedia(item.id, { categoryId: e.target.value ? Number(e.target.value) : null }))}
            aria-label="Category"
          >
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        )}
        <input
          className="field !py-2 text-sm"
          defaultValue={item.title}
          placeholder={item.kind === "IMAGE" ? "Caption (optional)" : "Title"}
          maxLength={200}
          onBlur={(e) => e.target.value !== item.title && run(() => updateMedia(item.id, { title: e.target.value }))}
          aria-label="Title or caption"
        />
        {item.kind === "IMAGE" && (
          <input
            className="field !py-2 text-sm"
            defaultValue={item.alt}
            placeholder="Describe the photo (helps Google)"
            maxLength={300}
            onBlur={(e) => e.target.value !== item.alt && run(() => updateMedia(item.id, { alt: e.target.value }))}
            aria-label="Photo description"
          />
        )}
        <div className="flex items-center justify-between gap-2 pt-1">
          {item.kind !== "EMBED" ? (
            <button className="text-sm font-medium text-forest-800 hover:text-leaf-600" onClick={() => run(() => toggleHero(item.id))}>
              {item.isHero ? "Remove as hero" : "★ Use as hero"}
            </button>
          ) : (
            <a href={item.url} target="_blank" rel="noopener" className="text-sm text-leaf-600 hover:underline">Open link ↗</a>
          )}
          <button
            className="text-sm text-wood-700 hover:underline"
            onClick={() => {
              if (confirm("Delete this permanently? This cannot be undone.")) run(() => deleteMedia(item.id));
            }}
          >
            Delete
          </button>
        </div>
      </div>
    </li>
  );
}
