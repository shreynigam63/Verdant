import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { InstagramIcon, MailIcon, PhoneIcon, PinIcon, WhatsAppIcon } from "@/components/site/icons";
import { getSettings } from "@/lib/settings";
import { whatsappLink } from "@/lib/whatsapp-link";

export const metadata: Metadata = {
  title: "Location & Contact",
  description: "How to reach Verdant Villa in Kashele near Karjat, Maharashtra. Directions, map, WhatsApp and enquiry form.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const s = await getSettings();
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.mapsQuery)}`;
  const mapEmbed = `https://www.google.com/maps?q=${encodeURIComponent(s.mapsQuery)}&z=14&output=embed`;

  return (
    <>
      <PageHeader eyebrow="Location & Contact" title="Come and stay" intro="In the green hills near Karjat, an easy drive from Mumbai and Pune." />

      <section className="container-x grid gap-12 py-14 sm:py-20 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-8">
          <div>
            <h2 className="text-3xl text-forest-900">Contact us</h2>
            <ul className="mt-6 space-y-4">
              <ContactRow icon={<WhatsAppIcon />} label="WhatsApp" href={whatsappLink(s.whatsappNumber, `Hi! I'd like to enquire about ${s.villaName}.`)} text={s.phoneDisplay} track />
              <ContactRow icon={<PhoneIcon />} label="Call" href={`tel:+${s.whatsappNumber}`} text={s.phoneDisplay} />
              <ContactRow icon={<MailIcon />} label="Email" href={`mailto:${s.email}`} text={s.email} />
              <ContactRow icon={<InstagramIcon />} label="Instagram" href={s.instagramUrl} text="@verdant_villa_13" external />
            </ul>
          </div>

          <div>
            <h2 className="text-3xl text-forest-900">Address</h2>
            <p className="mt-4 flex gap-3 leading-relaxed text-forest-800/85">
              <PinIcon className="mt-1 h-5 w-5 shrink-0 text-leaf-500" />
              {s.address}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={directions} target="_blank" rel="noopener" className="btn-primary">
                Get directions
              </a>
              <a href={s.mapsUrl} target="_blank" rel="noopener" className="btn-outline">
                Open in Google Maps
              </a>
            </div>
          </div>

          {(s.checkInTime || s.checkOutTime) && (
            <div className="card p-6">
              <h3 className="text-2xl text-forest-900">Stay times</h3>
              <dl className="mt-3 grid grid-cols-2 gap-4 text-sm">
                {s.checkInTime && (
                  <div>
                    <dt className="text-pebble-600">Check-in</dt>
                    <dd className="mt-1 font-semibold text-forest-900">{s.checkInTime}</dd>
                  </div>
                )}
                {s.checkOutTime && (
                  <div>
                    <dt className="text-pebble-600">Check-out</dt>
                    <dd className="mt-1 font-semibold text-forest-900">{s.checkOutTime}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}
        </div>

        <div id="enquire" className="scroll-mt-28">
          <h2 className="text-3xl text-forest-900">Send an enquiry</h2>
          <p className="mt-2 mb-6 text-forest-800/75">Share your dates and group size. We usually reply within a few hours.</p>
          <EnquiryForm villaName={s.villaName} whatsappNumber={s.whatsappNumber} maxGuests={s.maxGuests} />
        </div>
      </section>

      <section className="container-x pb-20">
        <div className="overflow-hidden rounded-3xl border border-cream-200 bg-cream-100">
          <iframe
            src={mapEmbed}
            title={`Map showing ${s.villaName}`}
            className="h-[380px] w-full sm:h-[460px]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>

      {s.houseRules && (
        <section className="container-x pb-20">
          <div className="card p-6 sm:p-10">
            <h2 className="text-3xl text-forest-900">House rules</h2>
            <p className="mt-4 whitespace-pre-line leading-relaxed text-forest-800/85">{s.houseRules}</p>
          </div>
        </section>
      )}
    </>
  );
}

function ContactRow({ icon, label, href, text, external, track }: { icon: React.ReactNode; label: string; href: string; text: string; external?: boolean; track?: boolean }) {
  return (
    <li>
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener" } : {})}
        {...(track ? { "data-track": "whatsapp" } : {})}
        className="group flex items-center gap-4"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-leaf-100 text-forest-800 transition group-hover:bg-forest-800 group-hover:text-cream-50">{icon}</span>
        <span className="min-w-0">
          <span className="block text-xs uppercase tracking-wider text-pebble-600">{label}</span>
          <span className="block break-all font-medium text-forest-900">{text}</span>
        </span>
      </a>
    </li>
  );
}
