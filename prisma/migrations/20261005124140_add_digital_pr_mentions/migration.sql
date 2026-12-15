-- CreateEnum
CREATE TYPE "DigitalPrSourceType" AS ENUM ('NEWS', 'EDITORIAL', 'BLOG', 'INDUSTRY_PUBLICATION', 'LOCAL_PUBLICATION', 'SOCIAL', 'CREATOR', 'VIDEO', 'PODCAST', 'FORUM', 'PARTNER', 'DIRECTORY', 'OTHER');

-- CreateEnum
CREATE TYPE "DigitalPrSignalType" AS ENUM ('BACKLINK', 'LINKED_MENTION', 'UNLINKED_MENTION', 'SOCIAL_MENTION', 'COLLABORATION', 'PARTNERSHIP', 'SPONSORSHIP', 'REVIEW', 'INTERVIEW', 'NEWS_COVERAGE', 'CREATOR_COVERAGE', 'EVENT_MENTION');

-- CreateEnum
CREATE TYPE "DigitalPrConfidence" AS ENUM ('HIGH', 'MEDIUM', 'LOW');

-- CreateTable
CREATE TABLE "DigitalPrMention" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "sourceDomain" TEXT NOT NULL,
    "sourceType" "DigitalPrSourceType" NOT NULL,
    "signalType" "DigitalPrSignalType" NOT NULL,
    "targetUrl" TEXT,
    "targetDomain" TEXT,
    "anchorText" TEXT,
    "title" TEXT,
    "author" TEXT,
    "publishedAt" TIMESTAMP(3),
    "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastConfirmedAt" TIMESTAMP(3),
    "brandMentioned" BOOLEAN NOT NULL DEFAULT false,
    "backlinkDetected" BOOLEAN NOT NULL DEFAULT false,
    "confidence" "DigitalPrConfidence" NOT NULL DEFAULT 'MEDIUM',
    "provider" TEXT NOT NULL,
    "providerRecordId" TEXT,
    "evidence" JSONB,
    "metadata" JSONB,

    CONSTRAINT "DigitalPrMention_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DigitalPrMention_websiteId_sourceType_idx" ON "DigitalPrMention"("websiteId", "sourceType");

-- CreateIndex
CREATE INDEX "DigitalPrMention_websiteId_signalType_idx" ON "DigitalPrMention"("websiteId", "signalType");

-- CreateIndex
CREATE INDEX "DigitalPrMention_websiteId_discoveredAt_idx" ON "DigitalPrMention"("websiteId", "discoveredAt");

-- CreateIndex
CREATE INDEX "DigitalPrMention_websiteId_sourceDomain_idx" ON "DigitalPrMention"("websiteId", "sourceDomain");

-- AddForeignKey
ALTER TABLE "DigitalPrMention" ADD CONSTRAINT "DigitalPrMention_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;
