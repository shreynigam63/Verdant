import Link from "next/link";

export default function NotFound() {
  return (
    <main className="leaf-pattern flex min-h-[100svh] flex-col items-center justify-center px-6 text-center text-cream-50">
      <p className="eyebrow !text-leaf-200">Page not found</p>
      <h1 className="mt-4 text-5xl sm:text-6xl">This path leads into the forest</h1>
      <p className="mt-4 max-w-md text-cream-100/80">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <Link href="/" className="btn-light mt-8">
        Back to Verdant Villa
      </Link>
    </main>
  );
}
