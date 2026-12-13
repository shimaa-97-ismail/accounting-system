-- CreateEnum
CREATE TYPE "CashFlowCategory" AS ENUM ('OPERATING', 'INVESTING', 'FINANCING', 'CASH', 'NON_CASH');

-- CreateTable
CREATE TABLE "CashFlowAccountMapping" (
    "id" TEXT NOT NULL,
    "fiscalYear" INTEGER,
    "accountId" TEXT NOT NULL,
    "category" "CashFlowCategory" NOT NULL,
    "isCashEquivalent" BOOLEAN NOT NULL DEFAULT false,
    "isNonCash" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CashFlowAccountMapping_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccountingSettings" (
    "id" TEXT NOT NULL,
    "fiscalYear" INTEGER NOT NULL,
    "cashAccountRootCodes" TEXT[],
    "cashAccountRootIds" TEXT[],
    "isClosed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccountingSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CashFlowAccountMapping_fiscalYear_idx" ON "CashFlowAccountMapping"("fiscalYear");

-- CreateIndex
CREATE INDEX "CashFlowAccountMapping_category_idx" ON "CashFlowAccountMapping"("category");

-- CreateIndex
CREATE UNIQUE INDEX "CashFlowAccountMapping_accountId_fiscalYear_key" ON "CashFlowAccountMapping"("accountId", "fiscalYear");

-- CreateIndex
CREATE UNIQUE INDEX "AccountingSettings_fiscalYear_key" ON "AccountingSettings"("fiscalYear");

-- AddForeignKey
ALTER TABLE "CashFlowAccountMapping" ADD CONSTRAINT "CashFlowAccountMapping_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "AccountChart"("id") ON DELETE CASCADE ON UPDATE CASCADE;
