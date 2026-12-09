ALTER TABLE "Order"
DROP CONSTRAINT "Order_createdById_fkey";

DROP INDEX "Order_createdById_orderDate_idx";

ALTER TABLE "Order"
DROP COLUMN "createdById";
