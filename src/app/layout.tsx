import type { Metadata, Viewport } from "next";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/inter";
import "./globals.css";

const siteUrl = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Verdant Villa | Private villa with infinity pool near Karjat",
    template: "%s | Verdant Villa",
  },
  description:
    "A private 3-bedroom holiday villa near Karjat with an infinity pool, 360° mountain views and a glass room open to the sky. Sleeps 12.",
  openGraph: { type: "website", locale: "en_IN", siteName: "Verdant Villa" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#1f3d2b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        {/* Content only fades in when JavaScript is running; otherwise it is always visible. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
