"use client";
import { useActionState } from "react";
import { login } from "../actions/auth";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {});
  return (
    <form action={action} className="card w-full max-w-sm space-y-5 p-8">
      <div>
        <p className="font-serif text-3xl text-forest-900">Verdant Villa</p>
        <p className="mt-1 text-sm text-pebble-600">Owner dashboard</p>
      </div>
      {state.error && (
        <p className="rounded-xl bg-wood-300/25 px-4 py-3 text-sm text-wood-700" role="alert">
          {state.error}
        </p>
      )}
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" defaultValue={state.email} autoComplete="username" className="field" required />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" className="field" required />
      </div>
      <button className="btn-primary w-full !py-3.5" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
