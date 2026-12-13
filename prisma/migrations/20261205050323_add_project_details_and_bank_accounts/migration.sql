/*
  Warnings:

  - A unique constraint covering the columns `[accountNumber,bankName]` on the table `ProjectBankAccount` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "beneficiaryCount" INTEGER,
ADD COLUMN     "location" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "ProjectBankAccount_accountNumber_bankName_key" ON "ProjectBankAccount"("accountNumber", "bankName");
