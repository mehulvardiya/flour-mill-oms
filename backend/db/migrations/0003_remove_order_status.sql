DROP INDEX IF EXISTS "Order_status_orderDate_idx";
ALTER TABLE "Order" DROP COLUMN IF EXISTS "status";
DROP TYPE IF EXISTS "OrderStatus";
