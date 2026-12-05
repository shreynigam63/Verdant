"use client";
import { useTransition } from "react";
import { deleteBlock } from "@/app/admin/actions/calendar";

export function DeleteBlockButton({ id, linked }: { id: number; linked: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      className="text-sm text-wood-700 hover:underline disabled:opacity-50"
      disabled={pending}
      onClick={() => confirm(linked ? "Remove these dates? The booking request will be marked as cancelled." : "Remove these dates? They become available again.") && start(() => deleteBlock(id))}
    >
      {pending ? "Removing…" : "Remove"}
    </button>
  );
}
