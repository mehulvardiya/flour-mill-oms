DO $$ BEGIN
  CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'USER');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'CONFIRMED', 'FULFILLED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "User" (
  "id" UUID PRIMARY KEY,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "role" "UserRole" NOT NULL DEFAULT 'USER',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "User_role_isActive_idx" ON "User"("role", "isActive");

CREATE TABLE IF NOT EXISTS "Shop" (
  "id" UUID PRIMARY KEY,
  "name" TEXT NOT NULL,
  "ownerName" TEXT NOT NULL,
  "mobileNumber" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "registrationDate" DATE NOT NULL DEFAULT CURRENT_DATE,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "Shop_name_idx" ON "Shop"("name");
CREATE INDEX IF NOT EXISTS "Shop_isActive_idx" ON "Shop"("isActive");

CREATE TABLE IF NOT EXISTS "Product" (
  "id" UUID PRIMARY KEY,
  "name" TEXT NOT NULL UNIQUE,
  "description" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "masterBagWeightGrams" INTEGER NOT NULL DEFAULT 30000,
  "variants" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "Product_isActive_name_idx" ON "Product"("isActive", "name");

CREATE TABLE IF NOT EXISTS "Order" (
  "id" UUID PRIMARY KEY,
  "orderNumber" SERIAL NOT NULL UNIQUE,
  "shopId" UUID NOT NULL REFERENCES "Shop"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "orderDate" DATE NOT NULL,
  "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
  "notes" TEXT,
  "totalWeightGrams" INTEGER NOT NULL DEFAULT 0,
  "items" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "Order_orderDate_shopId_idx" ON "Order"("orderDate", "shopId");
CREATE INDEX IF NOT EXISTS "Order_status_orderDate_idx" ON "Order"("status", "orderDate");
