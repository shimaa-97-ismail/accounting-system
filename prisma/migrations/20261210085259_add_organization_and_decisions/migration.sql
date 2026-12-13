/*
  Warnings:

  - You are about to drop the column `logoUrl` on the `Organization` table. All the data in the column will be lost.
  - You are about to drop the column `regNumber` on the `Organization` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "DecisionStatus" AS ENUM ('ACTIVE', 'ARCHIVED', 'REVOKED');

-- AlterTable
ALTER TABLE "Organization" DROP COLUMN "logoUrl",
DROP COLUMN "regNumber",
ADD COLUMN     "city" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "foundedYear" INTEGER,
ADD COLUMN     "governorate" TEXT,
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "logo" TEXT,
ADD COLUMN     "mission" TEXT,
ADD COLUMN     "registrationNumber" TEXT,
ADD COLUMN     "shortName" TEXT,
ADD COLUMN     "vision" TEXT,
ADD COLUMN     "website" TEXT,
ALTER COLUMN "name" DROP DEFAULT,
ALTER COLUMN "address" DROP DEFAULT,
ALTER COLUMN "taxNumber" DROP DEFAULT;

-- CreateTable
CREATE TABLE "Decision" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "decisionNumber" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "decisionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "category" TEXT,
    "attachments" TEXT[],
    "status" "DecisionStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Decision_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Decision_organizationId_idx" ON "Decision"("organizationId");

-- CreateIndex
CREATE INDEX "Decision_decisionDate_idx" ON "Decision"("decisionDate");

-- CreateIndex
CREATE INDEX "Decision_status_idx" ON "Decision"("status");

-- AddForeignKey
ALTER TABLE "Decision" ADD CONSTRAINT "Decision_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Decision" ADD CONSTRAINT "Decision_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
