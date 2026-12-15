-- CreateTable
CREATE TABLE "SeoPage" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "titleLength" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "descriptionLength" INTEGER NOT NULL,
    "descriptionMatch" BOOLEAN NOT NULL,
    "h1" TEXT NOT NULL,
    "h1Count" INTEGER NOT NULL,
    "status" INTEGER NOT NULL,
    "wordCount" INTEGER NOT NULL,
    "score" INTEGER NOT NULL,
    "issues" JSONB NOT NULL,
    "source" TEXT NOT NULL,
    "lastmod" TEXT,
    "analyzedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SeoPage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SeoPage_websiteId_url_key" ON "SeoPage"("websiteId", "url");

-- CreateIndex
CREATE INDEX "SeoPage_websiteId_idx" ON "SeoPage"("websiteId");

-- AddForeignKey
ALTER TABLE "SeoPage" ADD CONSTRAINT "SeoPage_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;