import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Owner dashboard", template: "%s | Verdant admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-[100svh] bg-cream-100">{children}</div>;
}
