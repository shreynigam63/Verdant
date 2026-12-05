import Link from "next/link";
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import { AdminNav } from "@/components/admin/AdminNav";
import { logout } from "../actions/auth";

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const [newEnquiries, newRequests] = await Promise.all([db.enquiry.count({ where: { status: "NEW" } }), db.bookingRequest.count({ where: { status: "NEW" } })]);

  const items = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/bookings", label: "Booking requests", badge: newRequests },
    { href: "/admin/calendar", label: "Calendar" },
    { href: "/admin/pricing", label: "Prices" },
    { href: "/admin/offers", label: "Offers & discounts" },
    { href: "/admin/enquiries", label: "Enquiries", badge: newEnquiries },
    { href: "/admin/media", label: "Photos & videos" },
    { href: "/admin/settings", label: "Site settings" },
  ];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-4 md:flex-row md:gap-8 md:px-6 md:py-8">
      <aside className="md:sticky md:top-8 md:h-fit md:w-56 md:shrink-0">
        <div className="mb-3 flex items-center justify-between md:mb-6 md:block">
          <Link href="/admin" className="font-serif text-2xl text-forest-900">
            Verdant <span className="text-pebble-600">admin</span>
          </Link>
          <div className="flex gap-3 text-sm md:mt-3">
            <Link href="/" target="_blank" className="text-leaf-600 hover:underline">
              View website ↗
            </Link>
            <form action={logout}>
              <button className="text-pebble-600 hover:text-forest-900">Log out</button>
            </form>
          </div>
        </div>
        <AdminNav items={items} />
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
