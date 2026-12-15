-- DropIndex
DROP INDEX "ThirdPartyObservation_provider_idx";

-- AlterTable
ALTER TABLE "Finding" ADD COLUMN     "classificationConfidence" TEXT,
ADD COLUMN     "criterionId" TEXT,
ADD COLUMN     "evidenceRef" JSONB,
ADD COLUMN     "needsLegalValidation" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "profile" TEXT,
ADD COLUMN     "status" TEXT;

-- AlterTable
ALTER TABLE "Website" ADD COLUMN     "markets" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "primaryProfile" TEXT NOT NULL DEFAULT 'ALGERIA';

-- CreateTable
CREATE TABLE "ScanEvidence" (
    "id" TEXT NOT NULL,
    "scanId" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "observedAt" TIMESTAMP(3) NOT NULL,
    "phasesRun" TEXT[],
    "scannerVersion" TEXT NOT NULL,
    "resources" JSONB NOT NULL,
    "cookies" JSONB NOT NULL,
    "technologies" JSONB NOT NULL,
    "banner" JSONB NOT NULL,
    "forms" JSONB NOT NULL,
    "piiIndicators" JSONB NOT NULL,
    "policyContact" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScanEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EvaluationResult" (
    "id" TEXT NOT NULL,
    "scanId" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "profile" TEXT NOT NULL,
    "findings" JSONB NOT NULL,
    "evaluatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EvaluationResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ScanEvidence_scanId_key" ON "ScanEvidence"("scanId");

-- CreateIndex
CREATE INDEX "ScanEvidence_websiteId_idx" ON "ScanEvidence"("websiteId");

-- CreateIndex
CREATE UNIQUE INDEX "EvaluationResult_scanId_key" ON "EvaluationResult"("scanId");

-- CreateIndex
CREATE INDEX "EvaluationResult_websiteId_idx" ON "EvaluationResult"("websiteId");

-- CreateIndex
CREATE INDEX "EvaluationResult_profile_idx" ON "EvaluationResult"("profile");

-- CreateIndex
CREATE INDEX "Finding_scanId_profile_idx" ON "Finding"("scanId", "profile");

-- AddForeignKey
ALTER TABLE "ScanEvidence" ADD CONSTRAINT "ScanEvidence_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "Scan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvaluationResult" ADD CONSTRAINT "EvaluationResult_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "Scan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
