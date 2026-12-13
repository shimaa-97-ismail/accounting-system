import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { bankAccountService } from "@/services/bank-account.service";
import { prisma } from "@/lib/prisma";
import StatementClient from "./StatementClient";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
};

export default async function StatementPage({ params, searchParams }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;
  const sp = await searchParams;

  let account;
  try {
    account = await bankAccountService.getById(id);
  } catch {
    notFound();
  }

  // التاريخ الافتراضي: من بداية السنة المالية
  const now = new Date();
  const fy = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const defaultFrom = `${fy}-07-01`;
  const defaultTo = new Date().toISOString().split("T")[0];

  const fromDate = sp.from ? new Date(sp.from) : new Date(defaultFrom);
  const toDate = sp.to ? new Date(sp.to) : new Date(defaultTo);

  // جلب الحركات
  const movements = await prisma.journalEntryLine.findMany({
    where: {
      accountId: account.chartAccountId,
      journalEntry: {
        status: "POSTED",
        date: { gte: fromDate, lte: toDate },
      },
    },
    include: {
      journalEntry: {
        select: {
          id: true,
          entryNumber: true,
          date: true,
          description: true,
          project: { select: { name: true } },
        },
      },
    },
    orderBy: [{ journalEntry: { date: "asc" } }, { journalEntry: { entryNumber: "asc" } }],
  });

  // الرصيد الافتتاحي (قبل fromDate)
  const openingRows = await prisma.journalEntryLine.groupBy({
    by: ["type"],
    where: {
      accountId: account.chartAccountId,
      journalEntry: {
        status: "POSTED",
        date: { lt: fromDate },
      },
    },
    _sum: { amount: true },
  });

  let openingDebit = 0;
  let openingCredit = 0;
  for (const r of openingRows) {
    const amt = Number(r._sum.amount ?? 0);
    if (r.type === "DEBIT") openingDebit += amt;
    else openingCredit += amt;
  }
  const openingBalance = openingDebit - openingCredit;

  return (
    <AppLayout title={`كشف حساب: ${account.name}`}>
      <StatementClient
        account={{
          id: account.id,
          name: account.name,
          accountNumber: account.accountNumber,
          iban: account.iban,
          chartAccountCode: account.chartAccount.code,
          chartAccountName: account.chartAccount.name,
          currency: account.currency,
        }}
        defaultFrom={defaultFrom}
        defaultTo={defaultTo}
        openingBalance={openingBalance}
        movements={movements.map((m) => ({
          id: m.id,
          date: m.journalEntry.date.toISOString(),
          entryId: m.journalEntry.id,
          entryNumber: m.journalEntry.entryNumber,
          description: m.description || m.journalEntry.description || "",
          projectName: m.journalEntry.project?.name || null,
          debit: m.type === "DEBIT" ? Number(m.amount) : 0,
          credit: m.type === "CREDIT" ? Number(m.amount) : 0,
        }))}
      />
    </AppLayout>
  );
}