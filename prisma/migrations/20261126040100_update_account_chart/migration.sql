-- AlterTable
ALTER TABLE "AccountChart" ADD COLUMN     "deactivatedAt" TIMESTAMP(3),
ADD COLUMN     "fiscalYear" INTEGER,
ADD COLUMN     "replacedBy" TEXT;

-- CreateTable
CREATE TABLE "FiscalYearSettings" (
    "fiscalYear" INTEGER NOT NULL,
    "accountsRootId" TEXT NOT NULL,
    "isClosed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "FiscalYearSettings_pkey" PRIMARY KEY ("fiscalYear")
);
