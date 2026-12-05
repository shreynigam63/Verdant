import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Verdant Villa collects, uses and protects your personal information.",
  alternates: { canonical: "/privacy" },
};

export default async function PrivacyPage() {
  const s = await getSettings();
  return (
    <>
      <PageHeader eyebrow="Privacy" title="Privacy policy" />
      <article className="container-x max-w-3xl space-y-6 py-14 leading-relaxed text-forest-800/90 sm:py-20 [&_h2]:mt-10 [&_h2]:text-3xl [&_h2]:text-forest-900 [&_li]:ml-5 [&_li]:list-disc">
        <p>
          This policy explains how {s.villaName} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) handles your personal data when you use this website,
          in line with India&apos;s Digital Personal Data Protection Act, 2023.
        </p>

        <h2>What we collect</h2>
        <ul>
          <li>Details you give us in an enquiry or booking request: your name, phone number, email, travel dates, number of guests and your message.</li>
          <li>
            Basic visit information, such as which page you arrived on and the website or advert that sent you. We do not store your IP address.
          </li>
        </ul>

        <h2>Why we use it</h2>
        <ul>
          <li>To reply to your enquiry and arrange your stay (based on your consent when you submit the form).</li>
          <li>To understand which of our adverts and posts bring visitors, so we can improve them.</li>
        </ul>

        <h2>Who we share it with</h2>
        <p>
          We never sell your data. We use trusted service providers to run this website: Render (hosting and database), Cloudinary (photos and videos),
          Resend (email notifications) and a WhatsApp notification service that alerts us to new enquiries. They only process data on our behalf.
        </p>

        <h2>How long we keep it</h2>
        <p>
          We keep enquiry details for as long as needed to handle your stay and any follow-up, and for up to 2 years afterwards unless the law requires
          longer. You can ask us to delete them sooner.
        </p>

        <h2>Cookies</h2>
        <p>
          We use a small number of essential cookies so the website works properly. If we use advertising or analytics cookies (for example from Meta
          or Google), we will only do so after you agree to them in the cookie notice.
        </p>

        <h2>Your rights</h2>
        <p>
          You may ask to access, correct or delete your personal data, or withdraw your consent, at any time. To do so, or to raise a concern, contact
          us at <a href={`mailto:${s.email}`} className="underline">{s.email}</a> or {s.phoneDisplay}. We will respond within a reasonable time.
        </p>

        <p className="pt-6 text-sm text-pebble-600">Last updated: December 2026</p>
      </article>
    </>
  );
}
