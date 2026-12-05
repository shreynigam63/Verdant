"use client";
import { useTransition } from "react";
import { deleteEnquiry, setEnquiryStatus } from "@/app/admin/actions/enquiries";

export function EnquiryActions({ id, status }: { id: number; status: "NEW" | "REPLIED" | "ARCHIVED" }) {
  const [pending, start] = useTransition();
  return (
    <div className={`flex flex-wrap items-center gap-2 ${pending ? "opacity-50" : ""}`}>
      <select
        className="field !w-auto !py-1.5 text-sm"
        value={status}
        onChange={(e) => start(() => setEnquiryStatus(id, e.target.value as typeof status))}
        aria-label="Status"
      >
        <option value="NEW">New</option>
        <option value="REPLIED">Replied</option>
        <option value="ARCHIVED">Archived</option>
      </select>
      <button
        className="text-sm text-wood-700 hover:underline"
        onClick={() => confirm("Delete this enquiry permanently?") && start(() => deleteEnquiry(id))}
      >
        Delete
      </button>
    </div>
  );
}
