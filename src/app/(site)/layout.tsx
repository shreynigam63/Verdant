import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader, type NavItem } from "@/components/site/SiteHeader";
import { WhatsAppFab } from "@/components/site/WhatsAppFab";
import { getSettings } from "@/lib/settings";
import { hasVideos } from "@/lib/media";
import { siteUrl } from "@/lib/env";
import { JsonLd } from "@/components/site/JsonLd";
import { availabilityEnabled } from "@/lib/booking";
import { offersVisible } from "@/lib/offers";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, videos, booking, offers] = await Promise.all([getSettings(), hasVideos(), availabilityEnabled(), offersVisible()]);

  // Menu items appear automatically once there is content for them.
  const nav: NavItem[] = [
    { href: "/gallery", label: "Gallery" },
    ...(booking ? [{ href: "/availability", label: "Availability & Prices" }] : []),
    ...(offers ? [{ href: "/offers", label: "Offers" }] : []),
    ...(videos ? [{ href: "/videos", label: "Videos" }] : []),
    { href: "/contact", label: "Location & Contact" },
  ];

  return (
    <>
      <SiteHeader nav={nav} villaName={s.villaName} bookHref={booking ? "/availability" : "/contact#enquire"} />
      <main id="main">{children}</main>
      <SiteFooter s={s} nav={nav} />
      <WhatsAppFab number={s.whatsappNumber} villaName={s.villaName} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "VacationRental",
          name: s.villaName,
          description: s.seoDescription,
          url: siteUrl(),
          telephone: `+${s.whatsappNumber}`,
          email: s.email,
          address: {
            "@type": "PostalAddress",
            streetAddress: s.address,
            addressLocality: "Kashele",
            addressRegion: "Maharashtra",
            postalCode: "410201",
            addressCountry: "IN",
          },
          containsPlace: {
            "@type": "Accommodation",
            occupancy: { "@type": "QuantitativeValue", maxValue: s.maxGuests },
            numberOfBedrooms: s.bedrooms,
          },
          amenityFeature: s.amenities.map((a) => ({ "@type": "LocationFeatureSpecification", name: a, value: true })),
          sameAs: [s.instagramUrl],
        }}
      />
    </>
  );
}
