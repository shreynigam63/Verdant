"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";

export async function setEnquiryStatus(id: number, status: "NEW" | "REPLIED" | "ARCHIVED") {
  await requireAdmin();
  await db.enquiry.update({ where: { id }, data: { status: z.enum(["NEW", "REPLIED", "ARCHIVED"]).parse(status) } });
  revalidatePath("/admin", "layout");
}

export async function deleteEnquiry(id: number) {
  await requireAdmin();
  await db.enquiry.delete({ where: { id } });
  revalidatePath("/admin", "layout");
}
