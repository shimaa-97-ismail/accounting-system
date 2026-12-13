import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import DashboardClient from "./DashboardClient";
import { computeBalance } from "@/lib/account-balance";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const now = new Date();
  const currentFiscalYear =
    now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;

  // ✅ السنة المالية الحالية
  const fyStart = new Date(currentFiscalYear, 6, 1);
  const fyEnd = new Date(currentFiscalYear + 1, 5, 30, 23, 59, 59);

  // ============ جلب البيانات بالتوازي ============
  const [
    accounts,
    revenueExpenseMovements,
    draftEntries,
    recentEntries,
    projects,
    cashAccounts,
    fixedAssets,
  ] = await Promise.all([
    // كل الحسابات (للـ KPI)
    prisma.accountChart.findMany({
      where: { isActive: true },
      select: {
        id: true, code: true, name: true, type: true, nature: true,
        openingBalance: true, debitTotal: true, creditTotal: true, isLeaf: true, parentId: true,
      },
    }),

    // حركة الإيرادات والمصروفات (السنة الحالية)
    prisma.journalEntryLine.groupBy({
      by: ["accountId", "type"],
      where: {
        journalEntry: {
          status: "POSTED",
          date: { gte: fyStart, lte: fyEnd },
        },
      },
      _sum: { amount: true },
    }),

    // القيود المسودة
    prisma.journalEntry.count({
      where: { status: "PENDING_REVIEW" },
    }),

    // آخر 5 قيود
    prisma.journalEntry.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true, entryNumber: true, date: true, description: true,
        status: true, project: { select: { name: true } },
        lines: { select: { type: true, amount: true } },
      },
    }),

    // المشاريع النشطة
    prisma.project.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true, code: true, budget: true },
      take: 5,
      orderBy: { createdAt: "desc" },
    }),

    // الحسابات النقدية
    prisma.accountChart.findMany({
      where: {
        isActive: true,
        OR: [
          { code: { startsWith: "1101" } },
          { code: { startsWith: "1102" } },
        ],
      },
      select: {
        id: true, code: true, name: true, nature: true,
        openingBalance: true, debitTotal: true, creditTotal: true, isLeaf: true,
      },
    }),

    // الأصول الثابتة (لتنبيهات)
    prisma.fixedAsset.findMany({
      where: { status: { in: ["ACTIVE", "FULLY_DEPRECIATED"] } },
      select: {
        id: true, code: true, name: true,
        purchaseCost: true, accumulatedDepreciation: true,
        salvageValue: true, status: true,
      },
    }),
  ]);

  // ============ حساب KPI ============

  // 1. إجمالي الأصول (ASSET + nature)
  const assetAccounts = accounts.filter((a) => a.type === "ASSET" && a.isLeaf);
  const totalAssets = assetAccounts.reduce((sum, a) => {
    return sum + computeBalance(a);
  }, 0);

  // 2. النقدية الحالية
  const cashBalance = cashAccounts.reduce((sum, a) => sum + computeBalance(a), 0);

  // 3. الإيرادات والمصروفات للسنة الحالية
  const movementMap = new Map<string, { debit: number; credit: number }>();
  for (const m of revenueExpenseMovements) {
    const cur = movementMap.get(m.accountId) ?? { debit: 0, credit: 0 };
    const amt = Number(m._sum.amount ?? 0);
    if (m.type === "DEBIT") cur.debit += amt;
    else cur.credit += amt;
    movementMap.set(m.accountId, cur);
  }

  // الحسابات الورقية للإيرادات والمصروفات
  const revenueAccounts = accounts.filter((a) => a.type === "REVENUE" && a.isLeaf);
  const expenseAccounts = accounts.filter((a) => a.type === "EXPENSE" && a.isLeaf);

  const totalRevenue = revenueAccounts.reduce((sum, a) => {
    const m = movementMap.get(a.id) ?? { debit: 0, credit: 0 };
    return sum + (a.nature === "CREDIT" ? m.credit - m.debit : m.debit - m.credit);
  }, 0);

  const totalExpenses = expenseAccounts.reduce((sum, a) => {
    const m = movementMap.get(a.id) ?? { debit: 0, credit: 0 };
    return sum + (a.nature === "DEBIT" ? m.debit - m.credit : m.credit - m.debit);
  }, 0);

  const netSurplus = totalRevenue - totalExpenses;

  // 4. الحسابات السالبة (سحب على المكشوف)
  const negativeCashAccounts = cashAccounts
    .filter((a) => computeBalance(a) < -0.01)
    .map((a) => ({ code: a.code, name: a.name, balance: computeBalance(a) }));

  // 5. أصول وصلت قيمة الإنقاذ
  const fullyDepreciatedAssets = fixedAssets
    .filter((a) => a.status === "FULLY_DEPRECIATED")
    .map((a) => ({ code: a.code, name: a.name }));

  // ============ بيانات الرسوم البيانية ============

  // ✅ حركة شهرية (آخر 6 شهور)
  const monthlyData = await getMonthlyRevenueExpenses(currentFiscalYear);

  return (
    <AppLayout title="لوحة التحكم">
      <DashboardClient
        userName={session.user.name ?? "مستخدم"}
        fiscalYearLabel={`${currentFiscalYear}/${currentFiscalYear + 1}`}
        kpi={{
          totalAssets,
          cashBalance,
          totalRevenue,
          totalExpenses,
          netSurplus,
        }}
        alerts={{
          draftEntries,
          negativeCashAccounts,
          fullyDepreciatedAssets,
        }}
        recentEntries={recentEntries.map((e) => ({
          id: e.id,
          entryNumber: e.entryNumber,
          date: e.date.toISOString(),
          description: e.description,
          status: e.status,
          projectName: e.project?.name ?? null,
          total: e.lines.filter((l) => l.type === "DEBIT").reduce((s, l) => s + Number(l.amount), 0),
        }))}
        activeProjects={projects.map((p) => ({
          id: p.id,
          code: p.code,
          name: p.name,
          budget: Number(p.budget),
        }))}
        monthlyData={monthlyData}
      />
    </AppLayout>
  );
}

// ✅ Helper: حركة شهرية لآخر 6 شهور
async function getMonthlyRevenueExpenses(fiscalYear: number) {
  const months: Array<{ year: number; month: number; label: string }> = [];
  const startDate = new Date(fiscalYear, 6, 1); // يوليو
  for (let i = 0; i < 12; i++) {
    const d = new Date(startDate);
    d.setMonth(d.getMonth() + i);
    months.push({
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      label: d.toLocaleDateString("ar-EG", { month: "short" }),
    });
  }

  const accounts = await prisma.accountChart.findMany({
    where: { isActive: true, isLeaf: true, type: { in: ["REVENUE", "EXPENSE"] } },
    select: { id: true, type: true, nature: true },
  });
  const revenueIds = accounts.filter((a) => a.type === "REVENUE").map((a) => a.id);
  const expenseIds = accounts.filter((a) => a.type === "EXPENSE").map((a) => a.id);

  const results = await Promise.all(
    months.map(async (m) => {
      const from = new Date(m.year, m.month - 1, 1);
      const to = new Date(m.year, m.month, 0, 23, 59, 59);

      const rows = await prisma.journalEntryLine.groupBy({
        by: ["accountId", "type"],
        where: {
          journalEntry: {
            status: "POSTED",
            date: { gte: from, lte: to },
          },
        },
        _sum: { amount: true },
      });

      let revenue = 0;
      let expenses = 0;

      for (const r of rows) {
        const amt = Number(r._sum.amount ?? 0);
        if (revenueIds.includes(r.accountId)) {
          revenue += r.type === "CREDIT" ? amt : -amt;
        } else if (expenseIds.includes(r.accountId)) {
          expenses += r.type === "DEBIT" ? amt : -amt;
        }
      }

      return { label: m.label, revenue, expenses };
    })
  );

  return results;
}