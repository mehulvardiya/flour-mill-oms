-- Keep product packaging and order-line snapshots in JSONB so the database
-- uses only the four core tables while retaining historical order details.
ALTER TABLE "Product"
ADD COLUMN "variants" JSONB NOT NULL DEFAULT '[]'::jsonb;

UPDATE "Product" AS p
SET "variants" = COALESCE(
    (
        SELECT jsonb_agg(
            jsonb_build_object(
                'id', v."id"::text,
                'label', v."label",
                'weightGrams', v."weightGrams",
                'unit', v."unit",
                'isActive', v."isActive"
            )
            ORDER BY v."createdAt", v."id"
        )
        FROM "ProductVariant" AS v
        WHERE v."productId" = p."id"
    ),
    '[]'::jsonb
);

ALTER TABLE "Order"
ADD COLUMN "items" JSONB NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN "whatsappStatus" TEXT NOT NULL DEFAULT 'NOT_SENT',
ADD COLUMN "whatsappRecipientNumber" TEXT,
ADD COLUMN "whatsappMessage" TEXT,
ADD COLUMN "whatsappProviderMessageId" TEXT,
ADD COLUMN "whatsappErrorMessage" TEXT,
ADD COLUMN "whatsappSentAt" TIMESTAMP(3);

UPDATE "Order" AS o
SET "items" = COALESCE(
    (
        SELECT jsonb_agg(
            jsonb_build_object(
                'id', i."id"::text,
                'productId', i."productId"::text,
                'variantId', i."variantId"::text,
                'productName', i."productNameSnapshot",
                'variantLabel', i."variantLabelSnapshot",
                'unit', i."unit",
                'quantity', i."quantity",
                'unitWeightGrams', i."unitWeightGrams",
                'totalWeightGrams', i."totalWeightGrams"
            )
            ORDER BY i."createdAt", i."id"
        )
        FROM "OrderItem" AS i
        WHERE i."orderId" = o."id"
    ),
    '[]'::jsonb
);

UPDATE "Order" AS o
SET "whatsappStatus" = w."status"::text,
    "whatsappRecipientNumber" = w."recipientNumber",
    "whatsappMessage" = w."message",
    "whatsappProviderMessageId" = w."providerMessageId",
    "whatsappErrorMessage" = w."errorMessage",
    "whatsappSentAt" = w."sentAt"
FROM "WhatsAppLog" AS w
WHERE w."orderId" = o."id"
  AND w."id" = (
      SELECT latest."id"
      FROM "WhatsAppLog" AS latest
      WHERE latest."orderId" = o."id"
      ORDER BY latest."createdAt" DESC, latest."id" DESC
      LIMIT 1
  );

DROP TABLE "OrderItem";
DROP TABLE "ProductVariant";
DROP TABLE "WhatsAppLog";
DROP TABLE "ActivityLog";
DROP TYPE "WhatsAppStatus";
