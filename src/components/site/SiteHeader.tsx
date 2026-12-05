"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CloseIcon, MenuIcon } from "./icons";

export type NavItem = { href: string; label: string };

export function SiteHeader({ nav, villaName, bookHref }: { nav: NavItem[]; villaName: string; bookHref: string }) {
  const pathname = usePathname();
  const overHero = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu after navigating to another page.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const solid = !overHero || scrolled || open;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-500 ease-soft ${
        solid ? "bg-cream-50/90 text-forest-900 shadow-[0_1px_0_rgba(31,61,43,0.08)] backdrop-blur-md" : "bg-transparent text-cream-50"
      }`}
    >
      <div className="container-x flex h-16 items-center justify-between sm:h-20">
        <Link href="/" className="font-serif text-2xl tracking-wide sm:text-[1.7rem]" aria-label={`${villaName} home`}>
          {villaName}
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`text-sm tracking-wide transition hover:opacity-100 ${
                pathname === item.href ? "opacity-100 font-semibold" : "opacity-80"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <Link href={bookHref} className={solid ? "btn-primary !py-2.5" : "btn-light !py-2.5"}>
            Book your stay
          </Link>
        </nav>

        <button
          type="button"
          className="-mr-2 p-2 md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <CloseIcon className="h-6 w-6" /> : <MenuIcon className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <nav id="mobile-menu" className="h-[calc(100svh-4rem)] bg-cream-50 md:hidden" aria-label="Mobile">
          <ul className="container-x flex flex-col gap-1 pt-6">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="block border-b border-cream-200 py-4 font-serif text-3xl text-forest-900">
                  {item.label}
                </Link>
              </li>
            ))}
            <li className="pt-8">
              <Link href={bookHref} className="btn-primary w-full !py-4 text-base">
                Book your stay
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
