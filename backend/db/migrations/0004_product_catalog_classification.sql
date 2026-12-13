ALTER TABLE "Product"
  ADD COLUMN IF NOT EXISTS "category" TEXT NOT NULL DEFAULT 'Other',
  ADD COLUMN IF NOT EXISTS "variety" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "company" TEXT NOT NULL DEFAULT '';

UPDATE "Product"
SET "category" = name,
    "variety" = name,
    "company" = 'Local / unbranded'
WHERE "category" = 'Other'
  AND "variety" = ''
  AND "company" = '';
