ALTER TABLE "Product"
ADD COLUMN IF NOT EXISTS "masterBagWeightGrams" INTEGER NOT NULL DEFAULT 30000;

UPDATE "Product"
SET "masterBagWeightGrams" = 20000,
    "updatedAt" = now()
WHERE lower(name) LIKE '%suji%'
  AND "masterBagWeightGrams" = 30000;
