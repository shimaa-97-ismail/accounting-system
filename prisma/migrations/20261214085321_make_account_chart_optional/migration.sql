-- DropForeignKey
ALTER TABLE "ProjectBankAccount" DROP CONSTRAINT "ProjectBankAccount_accountChartId_fkey";

-- AlterTable
ALTER TABLE "ProjectBankAccount" ALTER COLUMN "accountChartId" DROP NOT NULL,
ALTER COLUMN "bankName" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "ProjectBankAccount" ADD CONSTRAINT "ProjectBankAccount_accountChartId_fkey" FOREIGN KEY ("accountChartId") REFERENCES "AccountChart"("id") ON DELETE SET NULL ON UPDATE CASCADE;
