-- AlterTable
ALTER TABLE "FixedAsset" ADD COLUMN     "paymentAccountId" TEXT;

-- AddForeignKey
ALTER TABLE "FixedAsset" ADD CONSTRAINT "FixedAsset_paymentAccountId_fkey" FOREIGN KEY ("paymentAccountId") REFERENCES "AccountChart"("id") ON DELETE SET NULL ON UPDATE CASCADE;
