import { db } from "@/lib/db";
import { getBookingSettings, getPreviewContext, rulesFrom } from "@/lib/booking";
import { getTestOffers, toCampaignRule } from "@/lib/offers";
import { getImages } from "@/lib/media";
import { PageTitle } from "@/components/admin/PageTitle";
import { RulesForm } from "@/components/admin/offers/RulesForm";
import { OffersManager, type AdminCampaign } from "@/components/admin/offers/OffersManager";
import { PricePreview } from "@/components/admin/pricing/PricePreview";
import { todayIST, toISO } from "@/lib/pricing/dates";
import { campaignStatus, describeCampaign, pricesReady } from "@/lib/pricing/engine";

export const metadata = { title: "Offers & discounts" };

const ORDER = { live: 0, scheduled: 1, paused: 2, ended: 3 } as const;

export default async function OffersAdminPage() {
  const today = todayIST();
  const [b, ctx, rows, counts, images, testOffers] = await Promise.all([
    getBookingSettings(),
    getPreviewContext(),
    db.campaign.findMany({ orderBy: { showFrom: "desc" } }),
    db.bookingRequest.groupBy({ by: ["campaignId", "status"], where: { campaignId: { not: null } }, _count: true }),
    getImages(),
    getTestOffers(),
  ]);

  const count = (id: number, status?: string) => counts.filter((c) => c.campaignId === id && (!status || c.status === status)).reduce((s, c) => s + c._count, 0);
  const campaigns: AdminCampaign[] = rows
    .map((k) => {
      const showFrom = toISO(k.showFrom);
      const showUntil = toISO(k.showUntil);
      return {
        id: k.id,
        name: k.name,
        discountType: k.discountType,
        discountValue: k.discountValue,
        showFrom,
        showUntil,
        stayFrom: k.stayFrom ? toISO(k.stayFrom) : null,
        stayUntil: k.stayUntil ? toISO(k.stayUntil) : null,
        promoCode: k.promoCode,
        bannerText: k.bannerText,
        bannerMediaId: k.bannerMediaId,
        showOnSite: k.showOnSite,
        active: k.active,
        status: campaignStatus({ active: k.active, showFrom, showUntil }, today),
        summary: describeCampaign(toCampaignRule(k)),
        requests: count(k.id),
        confirmed: count(k.id, "CONFIRMED"),
      };
    })
    .sort((a, z) => ORDER[a.status] - ORDER[z.status]);

  return (
    <>
      <PageTitle title="Offers & discounts">
        Run offers with or without promo codes, and switch on automatic discounts. Guests always get the single biggest discount they qualify for. Change anything to see a before/after preview before you save.
      </PageTitle>
      {!pricesReady(b) && (
        <p className="mb-6 rounded-xl bg-wood-300/25 px-4 py-3 text-sm text-wood-700">
          Offers appear on the website once your standard prices are set on the <a href="/admin/pricing" className="underline">Prices</a> page.
        </p>
      )}
      <div className="space-y-6">
        <OffersManager campaigns={campaigns} images={images.map((i) => ({ id: i.id, url: i.url, alt: i.alt }))} ctx={ctx} today={today} />
        <RulesForm rules={rulesFrom(b)} ctx={ctx} />
        <PricePreview ctx={ctx} offers={testOffers} />
      </div>
    </>
  );
}
