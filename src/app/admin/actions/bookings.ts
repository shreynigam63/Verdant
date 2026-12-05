"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import { findClash } from "@/lib/booking";
import { formatDay, toISO } from "@/lib/pricing/dates";

type Result = { ok: boolean; message: string };

function refresh() {
  revalidatePath("/", "layout");
}

/** Confirming blocks the dates on our calendar (and on Airbnb at its next check). */
export async function confirmBooking(id: number): Promise<Result> {
  await requireAdmin();
  const r = await db.bookingRequest.findUnique({ where: { id }, include: { block: true } });
  if (!r) return { ok: false, message: "This request no longer exists." };
  if (r.status === "CONFIRMED") return { ok: true, message: "Already confirmed." };
  const clash = await findClash(toISO(r.checkIn), toISO(r.checkOut));
  if (clash) {
    const from = formatDay(toISO(clash.startDate), { year: false });
    const to = formatDay(toISO(clash.endDate), { year: false });
    return { ok: false, message: `Can't confirm: these dates overlap ${clash.source === "AIRBNB" ? "an Airbnb booking" : "another booking or blocked dates"} (${from} → ${to}).` };
  }
  await db.$transaction([
    db.calendarBlock.create({
      data: { source: "DIRECT", kind: "BOOKED", startDate: r.checkIn, endDate: r.checkOut, guestName: r.name, note: `Booking request #${r.id} · ${r.guests} guests`, bookingRequestId: r.id },
    }),
    db.bookingRequest.update({ where: { id }, data: { status: "CONFIRMED" } }),
  ]);
  refresh();
  return { ok: true, message: "Confirmed ✓ The dates are now blocked on your calendar." };
}

export async function declineBooking(id: number): Promise<Result> {
  await requireAdmin();
  await db.bookingRequest.updateMany({ where: { id, status: "NEW" }, data: { status: "DECLINED" } });
  refresh();
  return { ok: true, message: "Marked as declined." };
}

/** Cancels a confirmed booking and frees its dates. */
export async function cancelBooking(id: number): Promise<Result> {
  await requireAdmin();
  await db.$transaction([db.calendarBlock.deleteMany({ where: { bookingRequestId: id } }), db.bookingRequest.update({ where: { id }, data: { status: "CANCELLED" } })]);
  refresh();
  return { ok: true, message: "Cancelled. The dates are free again." };
}

export async function deleteBooking(id: number): Promise<Result> {
  await requireAdmin();
  const r = await db.bookingRequest.findUnique({ where: { id } });
  if (r?.status === "CONFIRMED") return { ok: false, message: "Cancel the booking first, then delete it." };
  await db.bookingRequest.deleteMany({ where: { id } });
  refresh();
  return { ok: true, message: "Deleted." };
}
