"use client";
import { useState, useTransition } from "react";
import { cancelBooking, confirmBooking, declineBooking, deleteBooking } from "@/app/admin/actions/bookings";

type Status = "NEW" | "CONFIRMED" | "DECLINED" | "CANCELLED";

export function BookingActions({ id, status }: { id: number; status: Status }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; message: string }>) => start(async () => setMsg(await fn()));

  return (
    <div className={`flex flex-col items-start gap-2 sm:items-end ${pending ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap gap-2">
        {status === "NEW" && (
          <>
            <button className="btn-primary !px-4 !py-2" disabled={pending} onClick={() => run(() => confirmBooking(id))}>
              Confirm booking
            </button>
            <button className="btn-outline !px-4 !py-2" disabled={pending} onClick={() => run(() => declineBooking(id))}>
              Decline
            </button>
          </>
        )}
        {status === "CONFIRMED" && (
          <button className="btn-outline !px-4 !py-2" disabled={pending} onClick={() => confirm("Cancel this booking and free the dates?") && run(() => cancelBooking(id))}>
            Cancel booking
          </button>
        )}
        {status !== "CONFIRMED" && (
          <button className="px-2 text-sm text-wood-700 hover:underline" disabled={pending} onClick={() => confirm("Delete this request permanently?") && run(() => deleteBooking(id))}>
            Delete
          </button>
        )}
      </div>
      {msg && <p className={`text-sm ${msg.ok ? "text-leaf-600" : "text-wood-700"}`}>{msg.message}</p>}
    </div>
  );
}
