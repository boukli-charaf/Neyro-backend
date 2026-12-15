-- Fix scan ownership: update metadata.ownerId for scans where website has owner but scan metadata doesn't
UPDATE "Scan" 
SET metadata = jsonb_set(
  COALESCE(metadata, '{}'::jsonb),
  '{ownerId}',
  to_jsonb(w."ownerId")
)
FROM "Website" w
WHERE "Scan"."websiteId" = w.id
  AND w."ownerId" IS NOT NULL
  AND (metadata IS NULL OR metadata->>'ownerId' IS NULL OR metadata->>'ownerId' != w."ownerId");