-- CreateEnum
CREATE TYPE "DiscountType" AS ENUM ('PERCENT', 'AMOUNT');

-- AlterTable
ALTER TABLE "BookingRequest" ADD COLUMN     "campaignId" INTEGER,
ADD COLUMN     "discount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "promoCode" TEXT;

-- AlterTable
ALTER TABLE "BookingSettings" ADD COLUMN     "demandEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "demandFreeBelow" INTEGER NOT NULL DEFAULT 25,
ADD COLUMN     "demandPercent" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN     "lastMinuteDays" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN     "lastMinuteEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastMinutePercent" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN     "longStayEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "longStayNights" INTEGER NOT NULL DEFAULT 4,
ADD COLUMN     "longStayPercent" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN     "minNightPrice" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Campaign" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "showFrom" DATE NOT NULL,
    "showUntil" DATE NOT NULL,
    "stayFrom" DATE,
    "stayUntil" DATE,
    "discountType" "DiscountType" NOT NULL,
    "discountValue" INTEGER NOT NULL,
    "promoCode" TEXT,
    "bannerText" TEXT NOT NULL DEFAULT '',
    "bannerMediaId" INTEGER,
    "showOnSite" BOOLEAN NOT NULL DEFAULT true,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Campaign_promoCode_key" ON "Campaign"("promoCode");

-- CreateIndex
CREATE INDEX "Campaign_showFrom_showUntil_idx" ON "Campaign"("showFrom", "showUntil");

-- AddForeignKey
ALTER TABLE "BookingRequest" ADD CONSTRAINT "BookingRequest_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_bannerMediaId_fkey" FOREIGN KEY ("bannerMediaId") REFERENCES "MediaItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
