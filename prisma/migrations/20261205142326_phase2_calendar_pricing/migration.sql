-- CreateEnum
CREATE TYPE "BlockSource" AS ENUM ('DIRECT', 'AIRBNB');

-- CreateEnum
CREATE TYPE "BlockKind" AS ENUM ('BOOKED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('NEW', 'CONFIRMED', 'DECLINED', 'CANCELLED');

-- CreateTable
CREATE TABLE "BookingSettings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "weekdayPrice" INTEGER NOT NULL DEFAULT 0,
    "weekendPrice" INTEGER NOT NULL DEFAULT 0,
    "minNights" INTEGER NOT NULL DEFAULT 1,
    "baseGuests" INTEGER NOT NULL DEFAULT 12,
    "extraGuestPrice" INTEGER NOT NULL DEFAULT 0,
    "cleaningFee" INTEGER NOT NULL DEFAULT 0,
    "securityDeposit" INTEGER NOT NULL DEFAULT 0,
    "bookingWindowMonths" INTEGER NOT NULL DEFAULT 12,
    "airbnbIcalUrl" TEXT NOT NULL DEFAULT '',
    "airbnbSyncedAt" TIMESTAMP(3),
    "airbnbSyncOkAt" TIMESTAMP(3),
    "airbnbSyncError" TEXT,
    "airbnbEventCount" INTEGER NOT NULL DEFAULT 0,
    "icalExportToken" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookingSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Season" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "weekdayPrice" INTEGER NOT NULL,
    "weekendPrice" INTEGER NOT NULL,
    "minNights" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Season_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DatePrice" (
    "date" DATE NOT NULL,
    "price" INTEGER NOT NULL,
    "minNights" INTEGER,
    "label" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "DatePrice_pkey" PRIMARY KEY ("date")
);

-- CreateTable
CREATE TABLE "CalendarBlock" (
    "id" SERIAL NOT NULL,
    "source" "BlockSource" NOT NULL,
    "kind" "BlockKind" NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "guestName" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "externalUid" TEXT,
    "bookingRequestId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CalendarBlock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingRequest" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "checkIn" DATE NOT NULL,
    "checkOut" DATE NOT NULL,
    "guests" INTEGER NOT NULL,
    "message" TEXT NOT NULL DEFAULT '',
    "total" INTEGER NOT NULL,
    "quote" JSONB NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'NEW',
    "whatsappSent" BOOLEAN NOT NULL DEFAULT false,
    "emailSent" BOOLEAN NOT NULL DEFAULT false,
    "notifyError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookingRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Season_startDate_endDate_idx" ON "Season"("startDate", "endDate");

-- CreateIndex
CREATE UNIQUE INDEX "CalendarBlock_bookingRequestId_key" ON "CalendarBlock"("bookingRequestId");

-- CreateIndex
CREATE INDEX "CalendarBlock_startDate_endDate_idx" ON "CalendarBlock"("startDate", "endDate");

-- CreateIndex
CREATE UNIQUE INDEX "CalendarBlock_source_externalUid_key" ON "CalendarBlock"("source", "externalUid");

-- CreateIndex
CREATE INDEX "BookingRequest_status_createdAt_idx" ON "BookingRequest"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "CalendarBlock" ADD CONSTRAINT "CalendarBlock_bookingRequestId_fkey" FOREIGN KEY ("bookingRequestId") REFERENCES "BookingRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;
