"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-[100svh] flex-col items-center justify-center bg-cream-50 px-6 text-center">
      <h1 className="text-4xl text-forest-900">Something went wrong</h1>
      <p className="mt-3 max-w-md text-forest-800/75">Please try again in a moment. If it keeps happening, contact us on WhatsApp.</p>
      <button onClick={reset} className="btn-primary mt-8">
        Try again
      </button>
    </main>
  );
}
