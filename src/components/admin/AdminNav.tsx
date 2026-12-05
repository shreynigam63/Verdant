"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type AdminNavItem = { href: string; label: string; badge?: number };

export function AdminNav({ items }: { items: AdminNavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col" aria-label="Dashboard">
      {items.map((i) => {
        const active = i.href === "/admin" ? pathname === "/admin" : pathname.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            className={`flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-sm whitespace-nowrap transition ${
              active ? "bg-forest-800 text-cream-50" : "text-forest-800 hover:bg-cream-200"
            }`}
          >
            {i.label}
            {!!i.badge && (
              <span className="min-w-6 rounded-full bg-wood-500 px-2 py-0.5 text-center text-xs font-bold text-white" aria-label={`${i.badge} new`}>
                {i.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
