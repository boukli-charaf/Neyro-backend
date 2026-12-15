-- CreateEnum
CREATE TYPE "BusinessType" AS ENUM ('PHYSICAL', 'DIGITAL', 'UNKNOWN');

-- AlterTable
ALTER TABLE "KeywordIdea" ALTER COLUMN "specificityScore" DROP NOT NULL,
ALTER COLUMN "specificityLevel" DROP NOT NULL;

-- AlterTable
ALTER TABLE "ScanSummary" ADD COLUMN     "compositeBreakdown" JSONB,
ADD COLUMN     "compositeGrade" TEXT,
ADD COLUMN     "compositeScore" INTEGER;

-- AlterTable
ALTER TABLE "Website" ADD COLUMN     "businessType" "BusinessType" NOT NULL DEFAULT 'UNKNOWN';
