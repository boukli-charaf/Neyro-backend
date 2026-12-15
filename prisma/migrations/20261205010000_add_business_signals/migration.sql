-- CreateTable
CREATE TABLE "BusinessSignal" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "scanId" TEXT,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "evidence" JSONB,
    "url" TEXT,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "BusinessSignal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BusinessSignal_websiteId_idx" ON "BusinessSignal"("websiteId");

-- CreateIndex
CREATE INDEX "BusinessSignal_websiteId_type_idx" ON "BusinessSignal"("websiteId", "type");

-- CreateIndex
CREATE INDEX "BusinessSignal_scanId_idx" ON "BusinessSignal"("scanId");

-- AddForeignKey
ALTER TABLE "BusinessSignal" ADD CONSTRAINT "BusinessSignal_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "Website"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessSignal" ADD CONSTRAINT "BusinessSignal_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "Scan"("id") ON DELETE SET NULL ON UPDATE CASCADE;