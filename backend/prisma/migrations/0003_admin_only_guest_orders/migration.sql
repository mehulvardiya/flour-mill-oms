ALTER TABLE "Order"
DROP CONSTRAINT "Order_createdById_fkey";

ALTER TABLE "Order"
ALTER COLUMN "createdById" DROP NOT NULL;

ALTER TABLE "Order"
ADD CONSTRAINT "Order_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

DELETE FROM "User"
WHERE "role" = 'USER';

CREATE TYPE "UserRole_new" AS ENUM ('ADMIN');

ALTER TABLE "User"
ALTER COLUMN "role" DROP DEFAULT;

ALTER TABLE "User"
ALTER COLUMN "role" TYPE "UserRole_new"
USING ("role"::text::"UserRole_new");

ALTER TYPE "UserRole" RENAME TO "UserRole_old";
ALTER TYPE "UserRole_new" RENAME TO "UserRole";
DROP TYPE "UserRole_old";

ALTER TABLE "User"
ALTER COLUMN "role" SET DEFAULT 'ADMIN';
