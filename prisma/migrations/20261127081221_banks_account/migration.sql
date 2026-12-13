-- CreateEnum
CREATE TYPE "BankAccountType" AS ENUM ('BANK', 'CASH');

-- CreateEnum
CREATE TYPE "BankAccountStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'CLOSED');

-- CreateEnum
CREATE TYPE "Currency" AS ENUM ('EGP', 'USD', 'EUR', 'SAR', 'AED');

-- AlterTable
ALTER TABLE "BankReconciliation" ADD COLUMN     "bankAccountId" TEXT;

-- AlterTable
ALTER TABLE "ProjectBankAccount" ADD COLUMN     "bankAccountId" TEXT;

-- CreateTable
CREATE TABLE "BankAccount" (
    "id" TEXT NOT NULL,
    "accountType" "BankAccountType" NOT NULL DEFAULT 'BANK',
    "name" TEXT NOT NULL,
    "bankName" TEXT,
    "branchName" TEXT,
    "accountNumber" TEXT,
    "iban" TEXT,
    "swiftCode" TEXT,
    "currency" "Currency" NOT NULL DEFAULT 'EGP',
    "cashierName" TEXT,
    "maxCashLimit" DECIMAL(15,2),
    "chartAccountId" TEXT NOT NULL,
    "status" "BankAccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "openingBalance" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "openingBalanceDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BankAccount_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BankAccount_chartAccountId_key" ON "BankAccount"("chartAccountId");

-- CreateIndex
CREATE INDEX "BankAccount_chartAccountId_idx" ON "BankAccount"("chartAccountId");

-- CreateIndex
CREATE INDEX "BankAccount_status_idx" ON "BankAccount"("status");

-- CreateIndex
CREATE INDEX "BankAccount_accountType_idx" ON "BankAccount"("accountType");

-- CreateIndex
CREATE UNIQUE INDEX "BankAccount_accountNumber_bankName_key" ON "BankAccount"("accountNumber", "bankName");

-- AddForeignKey
ALTER TABLE "ProjectBankAccount" ADD CONSTRAINT "ProjectBankAccount_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankReconciliation" ADD CONSTRAINT "BankReconciliation_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankAccount" ADD CONSTRAINT "BankAccount_chartAccountId_fkey" FOREIGN KEY ("chartAccountId") REFERENCES "AccountChart"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankAccount" ADD CONSTRAINT "BankAccount_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
