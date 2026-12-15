-- CreateEnum
CREATE TYPE "SearchEngineType" AS ENUM ('GOOGLE', 'BING', 'BAIDU', 'YANDEX', 'DUCKDUCKGO');

-- CreateEnum
CREATE TYPE "DeviceType" AS ENUM ('DESKTOP', 'MOBILE', 'TABLET');

-- CreateEnum
CREATE TYPE "TrackingStatus" AS ENUM ('ACTIVE', 'PAUSED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "CheckFrequency" AS ENUM ('DAILY', 'WEEKLY', 'BIWEEKLY', 'MONTHLY');

-- CreateEnum
CREATE TYPE "ProviderStatus" AS ENUM ('SUCCESS', 'RATE_LIMITED', 'AUTH_ERROR', 'INVALID_REQUEST', 'QUOTA_EXCEEDED', 'TIMEOUT', 'TEMPORARY_ERROR', 'PROVIDER_UNAVAILABLE', 'NOT_CONFIGURED', 'PARTIAL_SUCCESS');

-- CreateEnum
CREATE TYPE "SerpFeatureType" AS ENUM ('FEATURED_SNIPPET', 'PEOPLE_ALSO_ASK', 'LOCAL_PACK', 'KNOWLEDGE_PANEL', 'IMAGE_PACK', 'VIDEO_PACK', 'NEWS_PACK', 'SHOPPING_PACK', 'TOP_STORIES', 'RECIPE_PACK', 'SITELINKS', 'TWITTER', 'FAQ', 'RELATED_SEARCHES', 'ANSWER_BOX');

-- CreateEnum
CREATE TYPE "ContentCoverageStatus" AS ENUM ('COVERED', 'PARTIALLY_COVERED', 'NOT_DETECTED', 'UNCERTAIN');

-- CreateEnum
CREATE TYPE "SearchIntent" AS ENUM ('INFORMATIONAL', 'COMMERCIAL', 'TRANSACTIONAL', 'NAVIGATIONAL', 'LOCAL', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "GscConnectionStatus" AS ENUM ('NOT_CONNECTED', 'CONNECTED', 'ERROR', 'EXPIRED');

-- CreateEnum
CREATE TYPE "GscPropertyType" AS ENUM ('URL_PREFIX', 'DOMAIN');

-- CreateEnum
CREATE TYPE "SearchAppearance" AS ENUM ('WEB', 'IMAGE', 'VIDEO', 'NEWS', 'SHOPPING', 'MAP', 'OTHER');

-- CreateEnum
CREATE TYPE "BacklinkStatus" AS ENUM ('AVAILABLE', 'UNAVAILABLE', 'PROVIDER_NOT_CONFIGURED', 'PROVIDER_ERROR', 'NO_BACKLINKS_RETURNED');

-- CreateEnum
CREATE TYPE "DomainType" AS ENUM ('NEWS', 'INDUSTRY_PUBLICATION', 'BLOG', 'DIRECTORY', 'GOVERNMENT', 'EDUCATIONAL', 'FORUM', 'SOCIAL', 'BUSINESS_LISTING', 'UNKNOWN');

-- CreateTable
CREATE TABLE "TrackedKeyword" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "keyword" TEXT NOT NULL,
    "searchEngine" "SearchEngineType" NOT NULL DEFAULT 'GOOGLE',
    "location" TEXT,
    "language" TEXT,
    "device" "DeviceType" NOT NULL DEFAULT 'DESKTOP',
    "targetUrl" TEXT,
    "status" "TrackingStatus" NOT NULL DEFAULT 'ACTIVE',
    "checkFrequency" "CheckFrequency" NOT NULL DEFAULT 'WEEKLY',
    "lastCheckedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrackedKeyword_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KeywordRankingSnapshot" (
    "id" TEXT NOT NULL,
    "trackedKeywordId" TEXT NOT NULL,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "position" INTEGER,
    "rankingUrl" TEXT,
    "domain" TEXT NOT NULL,
    "found" BOOLEAN NOT NULL DEFAULT false,
    "serpResultCount" INTEGER,
    "provider" TEXT,
    "providerRequestId" TEXT,
    "metadata" JSONB,

    CONSTRAINT "KeywordRankingSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SerpSnapshot" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "keyword" TEXT NOT NULL,
    "searchEngine" "SearchEngineType" NOT NULL DEFAULT 'GOOGLE',
    "location" TEXT,
    "language" TEXT,
    "device" "DeviceType" NOT NULL DEFAULT 'DESKTOP',
    "searchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "provider" TEXT NOT NULL,
    "providerRequestId" TEXT,
    "resultCount" INTEGER,
    "status" "ProviderStatus" NOT NULL DEFAULT 'SUCCESS',
    "errorMessage" TEXT,
    "metadata" JSONB,

    CONSTRAINT "SerpSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SerpOrganicResult" (
    "id" TEXT NOT NULL,
    "serpSnapshotId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "rankGroup" INTEGER,
    "rankAbsolute" INTEGER,
    "title" TEXT,
    "url" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "snippet" TEXT,
    "resultType" TEXT,
    "isTargetDomain" BOOLEAN NOT NULL DEFAULT false,
    "metadata" JSONB,

    CONSTRAINT "SerpOrganicResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SerpFeature" (
    "id" TEXT NOT NULL,
    "serpSnapshotId" TEXT NOT NULL,
    "featureType" "SerpFeatureType" NOT NULL,
    "position" INTEGER,
    "title" TEXT,
    "url" TEXT,
    "domain" TEXT,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "SerpFeature_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KeywordIdea" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "keyword" TEXT NOT NULL,
    "avgMonthlySearches" INTEGER,
    "competition" TEXT,
    "competitionIndex" INTEGER,
    "location" TEXT,
    "language" TEXT,
    "provider" TEXT NOT NULL,
    "retrievedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "KeywordIdea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SearchQuestion" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "topic" TEXT,
    "source" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "location" TEXT,
    "language" TEXT,
    "frequency" INTEGER,
    "searchVolume" INTEGER,
    "confidence" DOUBLE PRECISION,
    "coverageStatus" "ContentCoverageStatus" NOT NULL DEFAULT 'NOT_DETECTED',
    "retrievedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "SearchQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Backlink" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "sourceDomain" TEXT NOT NULL,
    "targetUrl" TEXT NOT NULL,
    "targetDomain" TEXT NOT NULL,
    "anchorText" TEXT,
    "followStatus" TEXT,
    "firstSeenAt" TIMESTAMP(3),
    "lastSeenAt" TIMESTAMP(3),
    "status" "BacklinkStatus" NOT NULL DEFAULT 'AVAILABLE',
    "domainType" "DomainType" NOT NULL DEFAULT 'UNKNOWN',
    "provider" TEXT NOT NULL,
    "providerRecordId" TEXT,
    "retrievedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "Backlink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReferringDomain" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "domainType" "DomainType" NOT NULL DEFAULT 'UNKNOWN',
    "authorityMetric" DOUBLE PRECISION,
    "backlinkCount" INTEGER NOT NULL DEFAULT 0,
    "firstSeenAt" TIMESTAMP(3),
    "lastSeenAt" TIMESTAMP(3),
    "provider" TEXT NOT NULL,
    "retrievedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "ReferringDomain_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SearchConsoleConnection" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "googleAccountIdentifier" TEXT NOT NULL,
    "property" TEXT NOT NULL,
    "propertyType" "GscPropertyType" NOT NULL,
    "scope" TEXT NOT NULL DEFAULT 'https://www.googleapis.com/auth/webmasters.readonly',
    "status" "GscConnectionStatus" NOT NULL DEFAULT 'NOT_CONNECTED',
    "connectedAt" TIMESTAMP(3),
    "lastSyncAt" TIMESTAMP(3),
    "lastSyncStatus" TEXT,
    "encryptedAccessToken" TEXT,
    "encryptedRefreshToken" TEXT,
    "tokenExpiresAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SearchConsoleConnection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SearchConsoleMetric" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "connectionId" TEXT NOT NULL,
    "property" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "query" TEXT,
    "page" TEXT,
    "country" TEXT,
    "device" TEXT,
    "searchAppearance" "SearchAppearance",
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "impressions" INTEGER NOT NULL DEFAULT 0,
    "ctr" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "position" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "retrievedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "SearchConsoleMetric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoExternalData" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "source" TEXT,
    "provider" TEXT,
    "query" TEXT,
    "pageUrl" TEXT,
    "location" TEXT,
    "language" TEXT,
    "device" TEXT,
    "rawReference" TEXT,
    "normalizedData" JSONB,
    "retrievedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "SeoExternalData_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoContentOpportunity" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "opportunityType" TEXT NOT NULL,
    "topic" TEXT,
    "question" TEXT,
    "keyword" TEXT,
    "source" TEXT NOT NULL,
    "evidence" JSONB,
    "affectedUrl" TEXT,
    "confidence" DOUBLE PRECISION,
    "recommendation" TEXT,
    "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "SeoContentOpportunity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TrackedKeyword_websiteId_keyword_idx" ON "TrackedKeyword"("websiteId", "keyword");

-- CreateIndex
CREATE INDEX "TrackedKeyword_websiteId_status_idx" ON "TrackedKeyword"("websiteId", "status");

-- CreateIndex
CREATE INDEX "TrackedKeyword_websiteId_createdAt_idx" ON "TrackedKeyword"("websiteId", "createdAt");

-- CreateIndex
CREATE INDEX "KeywordRankingSnapshot_trackedKeywordId_checkedAt_idx" ON "KeywordRankingSnapshot"("trackedKeywordId", "checkedAt");

-- CreateIndex
CREATE INDEX "KeywordRankingSnapshot_trackedKeywordId_position_idx" ON "KeywordRankingSnapshot"("trackedKeywordId", "position");

-- CreateIndex
CREATE INDEX "SerpSnapshot_websiteId_keyword_searchedAt_idx" ON "SerpSnapshot"("websiteId", "keyword", "searchedAt");

-- CreateIndex
CREATE INDEX "SerpSnapshot_websiteId_searchedAt_idx" ON "SerpSnapshot"("websiteId", "searchedAt");

-- CreateIndex
CREATE INDEX "SerpOrganicResult_serpSnapshotId_position_idx" ON "SerpOrganicResult"("serpSnapshotId", "position");

-- CreateIndex
CREATE INDEX "SerpOrganicResult_serpSnapshotId_domain_idx" ON "SerpOrganicResult"("serpSnapshotId", "domain");

-- CreateIndex
CREATE INDEX "SerpFeature_serpSnapshotId_featureType_idx" ON "SerpFeature"("serpSnapshotId", "featureType");

-- CreateIndex
CREATE INDEX "KeywordIdea_websiteId_keyword_idx" ON "KeywordIdea"("websiteId", "keyword");

-- CreateIndex
CREATE INDEX "KeywordIdea_websiteId_provider_retrievedAt_idx" ON "KeywordIdea"("websiteId", "provider", "retrievedAt");

-- CreateIndex
CREATE INDEX "SearchQuestion_websiteId_question_idx" ON "SearchQuestion"("websiteId", "question");

-- CreateIndex
CREATE INDEX "SearchQuestion_websiteId_coverageStatus_idx" ON "SearchQuestion"("websiteId", "coverageStatus");

-- CreateIndex
CREATE INDEX "Backlink_websiteId_sourceDomain_idx" ON "Backlink"("websiteId", "sourceDomain");

-- CreateIndex
CREATE INDEX "Backlink_websiteId_retrievedAt_idx" ON "Backlink"("websiteId", "retrievedAt");

-- CreateIndex
CREATE INDEX "ReferringDomain_websiteId_domain_idx" ON "ReferringDomain"("websiteId", "domain");

-- CreateIndex
CREATE INDEX "ReferringDomain_websiteId_retrievedAt_idx" ON "ReferringDomain"("websiteId", "retrievedAt");

-- CreateIndex
CREATE INDEX "SearchConsoleConnection_websiteId_status_idx" ON "SearchConsoleConnection"("websiteId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "SearchConsoleConnection_websiteId_property_key" ON "SearchConsoleConnection"("websiteId", "property");

-- CreateIndex
CREATE INDEX "SearchConsoleMetric_websiteId_date_idx" ON "SearchConsoleMetric"("websiteId", "date");

-- CreateIndex
CREATE INDEX "SearchConsoleMetric_websiteId_query_idx" ON "SearchConsoleMetric"("websiteId", "query");

-- CreateIndex
CREATE INDEX "SearchConsoleMetric_websiteId_page_idx" ON "SearchConsoleMetric"("websiteId", "page");

-- CreateIndex
CREATE INDEX "SearchConsoleMetric_connectionId_date_idx" ON "SearchConsoleMetric"("connectionId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "SearchConsoleMetric_connectionId_date_query_page_country_de_key" ON "SearchConsoleMetric"("connectionId", "date", "query", "page", "country", "device", "searchAppearance");

-- CreateIndex
CREATE INDEX "SeoExternalData_websiteId_sourceType_retrievedAt_idx" ON "SeoExternalData"("websiteId", "sourceType", "retrievedAt");

-- CreateIndex
CREATE INDEX "SeoExternalData_websiteId_query_idx" ON "SeoExternalData"("websiteId", "query");

-- CreateIndex
CREATE INDEX "SeoContentOpportunity_websiteId_opportunityType_idx" ON "SeoContentOpportunity"("websiteId", "opportunityType");

-- CreateIndex
CREATE INDEX "SeoContentOpportunity_websiteId_discoveredAt_idx" ON "SeoContentOpportunity"("websiteId", "discoveredAt");

-- AddForeignKey
ALTER TABLE "TrackedKeyword" ADD CONSTRAINT "TrackedKeyword_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KeywordRankingSnapshot" ADD CONSTRAINT "KeywordRankingSnapshot_trackedKeywordId_fkey" FOREIGN KEY ("trackedKeywordId") REFERENCES "TrackedKeyword"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SerpSnapshot" ADD CONSTRAINT "SerpSnapshot_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SerpOrganicResult" ADD CONSTRAINT "SerpOrganicResult_serpSnapshotId_fkey" FOREIGN KEY ("serpSnapshotId") REFERENCES "SerpSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SerpFeature" ADD CONSTRAINT "SerpFeature_serpSnapshotId_fkey" FOREIGN KEY ("serpSnapshotId") REFERENCES "SerpSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KeywordIdea" ADD CONSTRAINT "KeywordIdea_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SearchQuestion" ADD CONSTRAINT "SearchQuestion_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Backlink" ADD CONSTRAINT "Backlink_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReferringDomain" ADD CONSTRAINT "ReferringDomain_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SearchConsoleConnection" ADD CONSTRAINT "SearchConsoleConnection_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SearchConsoleMetric" ADD CONSTRAINT "SearchConsoleMetric_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "SearchConsoleConnection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SearchConsoleMetric" ADD CONSTRAINT "SearchConsoleMetric_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeoExternalData" ADD CONSTRAINT "SeoExternalData_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeoContentOpportunity" ADD CONSTRAINT "SeoContentOpportunity_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;
