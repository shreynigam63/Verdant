import { db } from "@/lib/db";
import { getBookingSettings, getPreviewContext } from "@/lib/booking";
import { getTestOffers } from "@/lib/offers";
import { PageTitle } from "@/components/admin/PageTitle";
import { BasePricesForm } from "@/components/admin/pricing/BasePricesForm";
import { SeasonManager } from "@/components/admin/pricing/SeasonManager";
import { DatePriceManager } from "@/components/admin/pricing/DatePriceManager";
import { PricePreview } from "@/components/admin/pricing/PricePreview";
import { toISO } from "@/lib/pricing/dates";

export const metadata = { title: "Prices" };

export default async function PricingPage() {
  const [b, ctx, allSeasons, offers] = await Promise.all([getBookingSettings(), getPreviewContext(), db.season.findMany({ orderBy: { startDate: "asc" } }), getTestOffers()]);
  const seasons = allSeasons.map((x) => ({ id: x.id, name: x.name, start: toISO(x.startDate), end: toISO(x.endDate), weekdayPrice: x.weekdayPrice, weekendPrice: x.weekendPrice, minNights: x.minNights }));

  return (
    <>
      <PageTitle title="Prices">
        Which price applies to a night: <strong>special date</strong> first, otherwise <strong>season</strong>, otherwise the <strong>standard weekday / weekend</strong> price. Friday and Saturday nights count as the weekend.
        Offers and automatic discounts are set on the <a href="/admin/offers" className="underline">Offers &amp; discounts</a> page. Change any price to see a before/after preview before you save.
      </PageTitle>
      <div className="space-y-6">
        <BasePricesForm
          ctx={ctx}
          values={{
            weekdayPrice: b.weekdayPrice,
            weekendPrice: b.weekendPrice,
            minNights: b.minNights,
            baseGuests: b.baseGuests,
            extraGuestPrice: b.extraGuestPrice,
            cleaningFee: b.cleaningFee,
            securityDeposit: b.securityDeposit,
            bookingWindowMonths: b.bookingWindowMonths,
          }}
        />
        <div className="grid gap-6 xl:grid-cols-2">
          <SeasonManager seasons={seasons} ctx={ctx} />
          <DatePriceManager dates={ctx.config.dates} ctx={ctx} />
        </div>
        <PricePreview ctx={ctx} offers={offers} />
      </div>
    </>
  );
}
