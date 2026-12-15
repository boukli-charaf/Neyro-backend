-- CreateEnum
CREATE TYPE "ComplianceDocumentType" AS ENUM ('TERMS_OF_SERVICE', 'PRIVACY_POLICY', 'COOKIE_POLICY', 'REFUND_POLICY', 'DPA', 'MSA', 'CYBER_INSURANCE', 'OTHER');

-- CreateEnum
CREATE TYPE "ComplianceDocumentStatus" AS ENUM ('MISSING', 'DRAFTED', 'REVIEWED', 'ACTIVE', 'IGNORED');

-- CreateEnum
CREATE TYPE "LegalPageType" AS ENUM ('PRIVACY_POLICY', 'TERMS_CONDITIONS', 'COOKIE_POLICY', 'REFUND_POLICY', 'OTHER');

-- CreateEnum
CREATE TYPE "ComplianceSeverity" AS ENUM ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO');

-- CreateTable
CREATE TABLE "ComplianceDocument" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "type" "ComplianceDocumentType" NOT NULL,
    "status" "ComplianceDocumentStatus" NOT NULL,
    "isRecommended" BOOLEAN NOT NULL DEFAULT false,
    "sourceUrl" TEXT,
    "notes" TEXT,
    "lastReviewedAt" TIMESTAMP(3),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ComplianceDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JurisdictionProfile" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "regions" TEXT[],
    "regulatoryRegimes" TEXT[],
    "ruleVersion" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JurisdictionProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComplianceRule" (
    "id" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "jurisdiction" TEXT NOT NULL,
    "version" TEXT,
    "description" TEXT NOT NULL,
    "trigger" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "sourceRef" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ComplianceRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LegalPage" (
    "id" TEXT NOT NULL,
    "scanId" TEXT NOT NULL,
    "pageType" "LegalPageType" NOT NULL,
    "discoveredUrl" TEXT NOT NULL,
    "discoverySource" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "pageTitle" TEXT,
    "httpStatus" INTEGER,
    "finalUrl" TEXT,
    "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "LegalPage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FormObservation" (
    "id" TEXT NOT NULL,
    "scanId" TEXT NOT NULL,
    "formUrl" TEXT NOT NULL,
    "formSelector" TEXT,
    "fieldName" TEXT NOT NULL,
    "fieldType" TEXT NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT false,
    "label" TEXT,
    "placeholder" TEXT,
    "hasConsentMechanism" BOOLEAN NOT NULL DEFAULT false,
    "consentSelector" TEXT,
    "consentLabel" TEXT,
    "consentCheckedByDefault" BOOLEAN NOT NULL DEFAULT false,
    "consentRequired" BOOLEAN NOT NULL DEFAULT false,
    "policyLinked" BOOLEAN NOT NULL DEFAULT false,
    "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "FormObservation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ThirdPartyObservation" (
    "id" TEXT NOT NULL,
    "scanId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "pageUrl" TEXT NOT NULL,
    "requestDomain" TEXT,
    "embedType" TEXT,
    "observedBeforeConsent" BOOLEAN NOT NULL DEFAULT false,
    "observedAfterConsent" BOOLEAN NOT NULL DEFAULT false,
    "consentRelation" TEXT,
    "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "ThirdPartyObservation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrivacyClaim" (
    "id" TEXT NOT NULL,
    "scanId" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "textExcerpt" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "extractionMethod" TEXT NOT NULL,
    "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "PrivacyClaim_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrivacyConsistencyFinding" (
    "id" TEXT NOT NULL,
    "scanId" TEXT NOT NULL,
    "claimTopic" TEXT NOT NULL,
    "runtimeProviders" TEXT[],
    "status" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "recommendation" TEXT,
    "evidence" JSONB,
    "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "PrivacyConsistencyFinding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoHistorySnapshot" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "scanId" TEXT NOT NULL,
    "pageCount" INTEGER NOT NULL,
    "score" INTEGER NOT NULL,
    "grade" TEXT NOT NULL,
    "checks" JSONB,
    "issues" JSONB,
    "pages" JSONB,
    "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SeoHistorySnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoRedirectRecord" (
    "id" TEXT NOT NULL,
    "scanId" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "finalUrl" TEXT,
    "status" INTEGER NOT NULL,
    "redirectChain" TEXT[],
    "isInternal" BOOLEAN NOT NULL,
    "isBroken" BOOLEAN NOT NULL DEFAULT false,
    "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "SeoRedirectRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ComplianceDocument_websiteId_idx" ON "ComplianceDocument"("websiteId");

-- CreateIndex
CREATE INDEX "ComplianceDocument_type_idx" ON "ComplianceDocument"("type");

-- CreateIndex
CREATE INDEX "JurisdictionProfile_websiteId_idx" ON "JurisdictionProfile"("websiteId");

-- CreateIndex
CREATE UNIQUE INDEX "ComplianceRule_ruleId_key" ON "ComplianceRule"("ruleId");

-- CreateIndex
CREATE INDEX "ComplianceRule_jurisdiction_idx" ON "ComplianceRule"("jurisdiction");

-- CreateIndex
CREATE INDEX "ComplianceRule_category_idx" ON "ComplianceRule"("category");

-- CreateIndex
CREATE INDEX "LegalPage_scanId_idx" ON "LegalPage"("scanId");

-- CreateIndex
CREATE INDEX "LegalPage_pageType_idx" ON "LegalPage"("pageType");

-- CreateIndex
CREATE INDEX "FormObservation_scanId_idx" ON "FormObservation"("scanId");

-- CreateIndex
CREATE INDEX "FormObservation_formUrl_idx" ON "FormObservation"("formUrl");

-- CreateIndex
CREATE INDEX "ThirdPartyObservation_scanId_idx" ON "ThirdPartyObservation"("scanId");

-- CreateIndex
CREATE INDEX "ThirdPartyObservation_category_idx" ON "ThirdPartyObservation"("category");

-- CreateIndex
CREATE INDEX "ThirdPartyObservation_provider_idx" ON "ThirdPartyObservation"("provider");

-- CreateIndex
CREATE INDEX "PrivacyClaim_scanId_idx" ON "PrivacyClaim"("scanId");

-- CreateIndex
CREATE INDEX "PrivacyClaim_topic_idx" ON "PrivacyClaim"("topic");

-- CreateIndex
CREATE INDEX "PrivacyConsistencyFinding_scanId_idx" ON "PrivacyConsistencyFinding"("scanId");

-- CreateIndex
CREATE INDEX "PrivacyConsistencyFinding_status_idx" ON "PrivacyConsistencyFinding"("status");

-- CreateIndex
CREATE INDEX "SeoHistorySnapshot_websiteId_idx" ON "SeoHistorySnapshot"("websiteId");

-- CreateIndex
CREATE INDEX "SeoHistorySnapshot_scanId_idx" ON "SeoHistorySnapshot"("scanId");

-- CreateIndex
CREATE INDEX "SeoRedirectRecord_scanId_idx" ON "SeoRedirectRecord"("scanId");

-- CreateIndex
CREATE INDEX "SeoRedirectRecord_isBroken_idx" ON "SeoRedirectRecord"("isBroken");

-- AddForeignKey
ALTER TABLE "ComplianceDocument" ADD CONSTRAINT "ComplianceDocument_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JurisdictionProfile" ADD CONSTRAINT "JurisdictionProfile_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LegalPage" ADD CONSTRAINT "LegalPage_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "Scan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormObservation" ADD CONSTRAINT "FormObservation_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "Scan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ThirdPartyObservation" ADD CONSTRAINT "ThirdPartyObservation_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "Scan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivacyClaim" ADD CONSTRAINT "PrivacyClaim_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "Scan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivacyConsistencyFinding" ADD CONSTRAINT "PrivacyConsistencyFinding_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "Scan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeoHistorySnapshot" ADD CONSTRAINT "SeoHistorySnapshot_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeoHistorySnapshot" ADD CONSTRAINT "SeoHistorySnapshot_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "Scan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeoRedirectRecord" ADD CONSTRAINT "SeoRedirectRecord_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "Scan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
