-- Add keyword specificity fields to KeywordIdea
ALTER TABLE "KeywordIdea" ADD COLUMN "specificityScore" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "KeywordIdea" ADD COLUMN "specificityLevel" TEXT NOT NULL DEFAULT 'TOO_GENERAL';

-- Create index for filtering/sorting by specificity level
CREATE INDEX "KeywordIdea_websiteId_specificityLevel_idx" ON "KeywordIdea"("websiteId", "specificityLevel");
