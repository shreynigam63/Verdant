import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { fromISO, todayIST, toISO } from "@/lib/pricing/dates";
import { campaignStatus, describeCampaign, pricesReady, type CampaignRule } from "@/lib/pricing/engine";

type CampaignRow = {
  id: number;
  name: string;
  stayFrom: Date | null;
  stayUntil: Date | null;
  discountType: "PERCENT" | "AMOUNT";
  discountValue: number;
  promoCode: string | null;
};

/** A database offer in the form the price calculator uses. */
export function toCampaignRule(k: CampaignRow): CampaignRule {
  return {
    id: k.id,
    name: k.name,
    stayFrom: k.stayFrom ? toISO(k.stayFrom) : null,
    stayUntil: k.stayUntil ? toISO(k.stayUntil) : null,
    type: k.discountType === "AMOUNT" ? "amount" : "percent",
    value: k.discountValue,
    code: k.promoCode,
  };
}

/** Offers that are live today (Indian time): switched on, and today is within their dates. */
export const getLiveCampaigns = cache(async () => {
  await connection();
  const today = fromISO(todayIST());
  return db.campaign.findMany({
    where: { active: true, showFrom: { lte: today }, showUntil: { gte: today } },
    orderBy: [{ showFrom: "asc" }, { id: "asc" }],
    include: { bannerMedia: { select: { url: true, alt: true, width: true, height: true } } },
  });
});

export type PublicOffer = {
  id: number;
  name: string;
  bannerText: string;
  summary: string;
  code: string | null;
  until: string;
  image: { url: string; alt: string } | null;
  biggest: number;
};

export type RuleOffer = { title: string; text: string };

/** Everything the website shows about offers. Empty until prices are set. */
export const getPublicOffers = cache(async (): Promise<{ offers: PublicOffer[]; rules: RuleOffer[] }> => {
  const b = await db.bookingSettings.findUnique({ where: { id: 1 } });
  if (!b || !pricesReady(b)) return { offers: [], rules: [] };
  const live = await getLiveCampaigns();
  const offers = live
    .filter((k) => k.showOnSite)
    .map((k) => {
      const rule = toCampaignRule(k);
      return {
        id: k.id,
        name: k.name,
        bannerText: k.bannerText,
        summary: describeCampaign(rule),
        code: k.promoCode,
        until: toISO(k.showUntil),
        image: k.bannerMedia ? { url: k.bannerMedia.url, alt: k.bannerMedia.alt || k.name } : null,
        // Rough size for picking the headline offer: percent, or rupees as a share of a weekday night.
        biggest: rule.type === "percent" ? rule.value : (rule.value / Math.max(1, b.weekdayPrice)) * 100,
      };
    })
    .sort((a, z) => z.biggest - a.biggest);

  const rules: RuleOffer[] = [];
  if (b.lastMinuteEnabled && b.lastMinutePercent > 0) {
    rules.push({
      title: `Last-minute: ${b.lastMinutePercent}% off`,
      text: b.lastMinuteDays === 0 ? "When you check in today." : `When you check in within ${b.lastMinuteDays} day${b.lastMinuteDays === 1 ? "" : "s"}.`,
    });
  }
  if (b.longStayEnabled && b.longStayPercent > 0) {
    rules.push({ title: `Long stays: ${b.longStayPercent}% off`, text: `When you stay ${b.longStayNights} nights or more.` });
  }
  return { offers, rules };
});

/** True when there's something to show on the Offers page. */
export async function offersVisible(): Promise<boolean> {
  const { offers, rules } = await getPublicOffers();
  return offers.length + rules.length > 0;
}

/** A live offer for a promo code a guest typed, or null. */
export async function findLiveCampaignByCode(code: string): Promise<CampaignRule | null> {
  const clean = code.trim().toUpperCase();
  if (!/^[A-Z0-9-]{3,20}$/.test(clean)) return null;
  const live = await getLiveCampaigns();
  const k = live.find((x) => x.promoCode === clean);
  return k ? toCampaignRule(k) : null;
}

const STATUS_WORD = { live: "live", scheduled: "starts later", ended: "ended", paused: "paused" } as const;

/** Every offer (any status), for the dashboard's "Test a stay". */
export async function getTestOffers() {
  const today = todayIST();
  const all = await db.campaign.findMany({ orderBy: { showFrom: "desc" } });
  return all.map((k) => {
    const status = campaignStatus({ active: k.active, showFrom: toISO(k.showFrom), showUntil: toISO(k.showUntil) }, today);
    return { id: k.id, label: `${k.promoCode ?? k.name} (${STATUS_WORD[status]})`, rule: toCampaignRule(k) };
  });
}
