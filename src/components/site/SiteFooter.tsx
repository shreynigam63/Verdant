import Link from "next/link";
import type { Settings } from "@/lib/settings";
import { whatsappLink } from "@/lib/whatsapp-link";
import { InstagramIcon, MailIcon, PhoneIcon, PinIcon, WhatsAppIcon } from "./icons";
import type { NavItem } from "./SiteHeader";

export function SiteFooter({ s, nav }: { s: Settings; nav: NavItem[] }) {
  return (
    <footer className="leaf-pattern text-cream-100">
      <div className="container-x grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-serif text-3xl text-cream-50">{s.villaName}</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-cream-200/80">{s.tagline}</p>
          <div className="mt-6 flex gap-3">
            <a href={whatsappLink(s.whatsappNumber)} className="rounded-full bg-white/10 p-3 transition hover:bg-white/20" aria-label="WhatsApp" data-track="whatsapp">
              <WhatsAppIcon />
            </a>
            <a href={s.instagramUrl} target="_blank" rel="noopener" className="rounded-full bg-white/10 p-3 transition hover:bg-white/20" aria-label="Instagram">
              <InstagramIcon />
            </a>
            <a href={`mailto:${s.email}`} className="rounded-full bg-white/10 p-3 transition hover:bg-white/20" aria-label="Email">
              <MailIcon />
            </a>
          </div>
        </div>
        <div>
          <p className="eyebrow !text-leaf-200">Explore</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="text-cream-200/85 transition hover:text-white">
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/privacy" className="text-cream-200/85 transition hover:text-white">
                Privacy policy
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="eyebrow !text-leaf-200">Get in touch</p>
          <ul className="mt-4 space-y-3 text-sm text-cream-200/85">
            <li className="flex gap-3">
              <PhoneIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <a href={`tel:+${s.whatsappNumber}`} className="hover:text-white">{s.phoneDisplay}</a>
            </li>
            <li className="flex gap-3">
              <MailIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <a href={`mailto:${s.email}`} className="break-all hover:text-white">{s.email}</a>
            </li>
            <li className="flex gap-3">
              <PinIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{s.address}</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-6 text-xs text-cream-200/60 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {s.villaName}. All rights reserved.</p>
          <p>Kashele · Karjat · Maharashtra</p>
        </div>
      </div>
    </footer>
  );
}
