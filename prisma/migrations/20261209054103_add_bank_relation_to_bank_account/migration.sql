/*
  Warnings:

  - You are about to drop the column `fiscalYear` on the `AccountChart` table. All the data in the column will be lost.
  - You are about to drop the column `replacedBy` on the `AccountChart` table. All the data in the column will be lost.
  - The `attachments` column on the `Project` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "AccountChart" DROP COLUMN "fiscalYear",
DROP COLUMN "replacedBy";

-- AlterTable
ALTER TABLE "BankAccount" ADD COLUMN     "bankId" TEXT;

-- AlterTable
ALTER TABLE "Project" DROP COLUMN "attachments",
ADD COLUMN     "attachments" TEXT[];

-- AlterTable
ALTER TABLE "ProjectBankAccount" ADD COLUMN     "bankId" TEXT;

-- CreateTable
CREATE TABLE "Bank" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Bank_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Bank_name_key" ON "Bank"("name");

-- CreateIndex
CREATE INDEX "AccountChart_isActive_idx" ON "AccountChart"("isActive");

-- CreateIndex
CREATE INDEX "BankAccount_bankId_idx" ON "BankAccount"("bankId");

-- AddForeignKey
ALTER TABLE "ProjectBankAccount" ADD CONSTRAINT "ProjectBankAccount_bankId_fkey" FOREIGN KEY ("bankId") REFERENCES "Bank"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankAccount" ADD CONSTRAINT "BankAccount_bankId_fkey" FOREIGN KEY ("bankId") REFERENCES "Bank"("id") ON DELETE SET NULL ON UPDATE CASCADE;
