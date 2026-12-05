import { whatsappLink } from "@/lib/whatsapp-link";
import { WhatsAppIcon } from "./icons";

/** Floating WhatsApp button (bottom-right), always within thumb reach. */
export function WhatsAppFab({ number, villaName }: { number: string; villaName: string }) {
  return (
    <a
      href={whatsappLink(number, `Hi! I'm interested in staying at ${villaName}.`)}
      className="fixed right-4 bottom-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#177a47] text-white shadow-lg shadow-forest-900/25 transition hover:scale-105 sm:right-6 sm:bottom-6"
      aria-label="Chat with us on WhatsApp"
      data-track="whatsapp"
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  );
}
