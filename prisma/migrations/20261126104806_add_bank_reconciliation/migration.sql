-- CreateEnum
CREATE TYPE "ReconciliationStatus" AS ENUM ('DRAFT', 'COMPLETED');

-- CreateEnum
CREATE TYPE "ReconciliationSide" AS ENUM ('BANK', 'BOOK');

-- CreateEnum
CREATE TYPE "ReconciliationItemType" AS ENUM ('DEPOSIT_IN_TRANSIT', 'OUTSTANDING_CHECK', 'BANK_ERROR', 'BANK_CHARGE', 'BANK_INTEREST', 'NSF_CHECK', 'BOOK_ERROR', 'DIRECT_COLLECTION');

-- CreateEnum
CREATE TYPE "ReconciliationDirection" AS ENUM ('ADD', 'SUBTRACT');

-- CreateTable
CREATE TABLE "BankReconciliation" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "fiscalYear" INTEGER NOT NULL,
    "periodType" TEXT NOT NULL,
    "fromDate" TIMESTAMP(3) NOT NULL,
    "toDate" TIMESTAMP(3) NOT NULL,
    "bookOpeningBalance" DECIMAL(15,2) NOT NULL,
    "bookClosingBalance" DECIMAL(15,2) NOT NULL,
    "bankClosingBalance" DECIMAL(15,2) NOT NULL,
    "adjustedBookBalance" DECIMAL(15,2) NOT NULL,
    "adjustedBankBalance" DECIMAL(15,2) NOT NULL,
    "status" "ReconciliationStatus" NOT NULL DEFAULT 'DRAFT',
    "isBalanced" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdById" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BankReconciliation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BankReconciliationItem" (
    "id" TEXT NOT NULL,
    "reconciliationId" TEXT NOT NULL,
    "side" "ReconciliationSide" NOT NULL,
    "type" "ReconciliationItemType" NOT NULL,
    "direction" "ReconciliationDirection" NOT NULL,
    "description" TEXT NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "reference" TEXT,
    "itemDate" TIMESTAMP(3),

    CONSTRAINT "BankReconciliationItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BankReconciliation_accountId_idx" ON "BankReconciliation"("accountId");

-- CreateIndex
CREATE INDEX "BankReconciliation_fiscalYear_periodType_idx" ON "BankReconciliation"("fiscalYear", "periodType");

-- CreateIndex
CREATE INDEX "BankReconciliationItem_reconciliationId_idx" ON "BankReconciliationItem"("reconciliationId");

-- CreateIndex
CREATE INDEX "BankReconciliationItem_side_idx" ON "BankReconciliationItem"("side");

-- AddForeignKey
ALTER TABLE "BankReconciliation" ADD CONSTRAINT "BankReconciliation_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "AccountChart"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankReconciliation" ADD CONSTRAINT "BankReconciliation_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankReconciliationItem" ADD CONSTRAINT "BankReconciliationItem_reconciliationId_fkey" FOREIGN KEY ("reconciliationId") REFERENCES "BankReconciliation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
