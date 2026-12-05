"use client";
import { useState, useTransition } from "react";
import { sendTestNotification } from "@/app/admin/actions/notify";

export function TestNotifyButton() {
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <div>
      <button
        className="btn-outline !py-2"
        disabled={pending}
        onClick={() => start(async () => setMsg((await sendTestNotification()).message))}
      >
        {pending ? "Sending…" : "Send me a test alert"}
      </button>
      {msg && <p className="mt-2 text-sm text-forest-800">{msg}</p>}
    </div>
  );
}
