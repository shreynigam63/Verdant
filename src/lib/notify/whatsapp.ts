import "server-only";
import { env } from "@/lib/env";

/**
 * Sends a WhatsApp message to the owner.
 * Provider today: CallMeBot (free). To switch to Meta's official WhatsApp
 * Cloud API later, add a new branch here; nothing else needs to change.
 */
export async function sendOwnerWhatsApp(text: string): Promise<"sent" | "skipped"> {
  const provider = (env("WHATSAPP_PROVIDER") ?? "callmebot").toLowerCase();
  if (provider === "none") return "skipped";

  const phone = env("CALLMEBOT_PHONE");
  const apiKey = env("CALLMEBOT_API_KEY");
  if (!phone || !apiKey) return "skipped";

  const url = new URL("https://api.callmebot.com/whatsapp.php");
  url.searchParams.set("phone", phone.startsWith("+") ? phone : `+${phone}`);
  url.searchParams.set("text", text);
  url.searchParams.set("apikey", apiKey);

  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  const body = await res.text();
  // CallMeBot returns 200 even for some errors, so also check the text.
  if (!res.ok || /error|invalid|not\s+allowed/i.test(body)) {
    throw new Error(`WhatsApp (CallMeBot) failed: ${res.status} ${body.replace(/<[^>]+>/g, " ").slice(0, 200).trim()}`);
  }
  return "sent";
}
