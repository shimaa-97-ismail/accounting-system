import { financialStatementsRepository } from "@/repositories/financial-statements.repository";
import {
  incomeExpenseParamsSchema,
    trialBalanceParamsSchema,
    balanceSheetParamsSchema
//   type IncomeExpenseParams,
} from "../lib/validations/financial-statements";
import { getPeriodRange } from "@/lib/periods";
import { prisma } from "@/lib/prisma";
import { ValidationError, NotFoundError } from "@/lib/error";
import type {
  IncomeExpenseStatement,
  StatementAccount,
  TrialBalance,
   BalanceSheet,
  BalanceSheetAccount,
} from "@/types/financial-statements";

type RawAccount = {
  id: string;
  code: string;
  name: string;
  parentId: string | null;
  type: string;
  nature: string;
  level: number;
  isLeaf: boolean;
};

type AccountNode = RawAccount & {
  debit: number;
  credit: number;
  balance: number;
  children: AccountNode[];
};

export const financialStatementsService = {
  async getIncomeExpenseStatement(
    rawParams: unknown
  ): Promise<IncomeExpenseStatement> {
    // 1. التحقق من المدخلات
    const parsed = incomeExpenseParamsSchema.safeParse(rawParams);
    if (!parsed.success) {
      throw new ValidationError("معاملات غير صالحة", parsed.error.flatten().fieldErrors);
    }
    const params = parsed.data;

    // 2. حساب نطاق الفترة
    const period = getPeriodRange({
      fiscalYear: params.fiscalYear,
      periodType: params.periodType,
    });

    // 3. لو فيه projectId، تأكد من وجوده
    let projectName: string | null = null;
    if (params.projectId) {
      const project = await prisma.project.findUnique({
        where: { id: params.projectId },
        select: { name: true },
      });
      if (!project) throw new NotFoundError("المشروع غير موجود");
      projectName = project.name;
    }

    // 4. جلب الحسابات + الحركات بالتوازي
    const [accounts, movements] = await Promise.all([
      financialStatementsRepository.getRevenueAndExpenseAccounts(),
      financialStatementsRepository.getMovements({
        from: period.from,
        to: period.to,
        projectId: params.projectId,
      }),
    ]);

    // 5. بناء خريطة الحركات
    const movementsMap = new Map<string, { debit: number; credit: number }>();
    for (const m of movements) {
      const cur = movementsMap.get(m.accountId) ?? { debit: 0, credit: 0 };
      const amt = Number(m._sum.amount ?? 0);
      if (m.type === "DEBIT") cur.debit += amt;
      else cur.credit += amt;
      movementsMap.set(m.accountId, cur);
    }

    // 6. بناء الشجرة + حساب الأرصدة
    const byId = new Map<string, AccountNode>();
    for (const acc of accounts) {
      byId.set(acc.id, {
        ...acc,
        debit: 0,
        credit: 0,
        balance: 0,
        children: [],
      });
    }

    const roots: AccountNode[] = [];
    for (const node of byId.values()) {
      if (node.parentId && byId.has(node.parentId)) {
        byId.get(node.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    }

    // 7. توزيع الحركات على الحسابات
    for (const node of byId.values()) {
      const mov = movementsMap.get(node.id);
      if (mov) {
        node.debit = mov.debit;
        node.credit = mov.credit;
      }
    }

    // 8. حساب الأرصدة (bottom-up)
    function computeBalance(node: AccountNode): number {
      if (node.children.length > 0) {
        node.balance = node.children.reduce(
          (sum, c) => sum + computeBalance(c),
          0
        );
      } else {
        node.balance =
          node.nature === "DEBIT"
            ? node.debit - node.credit
            : node.credit - node.debit;
      }
      return node.balance;
    }

    for (const root of roots) computeBalance(root);

    // 9. فلترة: نشيل أي فرع رصيده = 0 (مفيش حركة في الفترة)
    function pruneEmpty(node: AccountNode): AccountNode | null {
      const prunedChildren = node.children
        .map(pruneEmpty)
        .filter((n): n is AccountNode => n !== null);

      if (Math.abs(node.balance) < 0.01 && prunedChildren.length === 0) {
        return null;
      }

      return { ...node, children: prunedChildren };
    }

    const prunedRoots = roots
      .map(pruneEmpty)
      .filter((n): n is AccountNode => n !== null);

    // 10. فصل الإيرادات عن المصروفات
    const revenueRoots = prunedRoots.filter((r) => r.type === "REVENUE");
    const expenseRoots = prunedRoots.filter((r) => r.type === "EXPENSE");

    const totalRevenue = revenueRoots.reduce((s, r) => s + r.balance, 0);
    const totalExpense = expenseRoots.reduce((s, r) => s + r.balance, 0);
    const netSurplus = totalRevenue - totalExpense;

    // 11. تحويل AccountNode → StatementAccount (نسخة نظيفة للعميل)
    const toStatement = (node: AccountNode): StatementAccount => ({
      id: node.id,
      code: node.code,
      name: node.name,
      level: node.level,
      balance: node.balance,
      isLeaf: node.isLeaf,
      children: node.children.map(toStatement),
    });

    // 12. النتيجة النهائية
    return {
      meta: {
        periodLabel: period.label,
        from: period.from.toISOString(),
        to: period.to.toISOString(),
        scope: params.projectId
          ? { type: "project", projectId: params.projectId, projectName: projectName! }
          : { type: "organization" },
        generatedAt: new Date().toISOString(),
      },
      revenues: {
        groups: revenueRoots.map(toStatement),
        total: totalRevenue,
      },
      expenses: {
        groups: expenseRoots.map(toStatement),
        total: totalExpense,
      },
      netSurplus,
      status: Math.abs(netSurplus) < 0.01 ? "balanced" : netSurplus > 0 ? "surplus" : "deficit",
    };
  },
  async getTrialBalance(rawParams: unknown): Promise<TrialBalance> {
  // 1. التحقق من المدخلات
  const parsed = trialBalanceParamsSchema.safeParse(rawParams);
  if (!parsed.success) {
    throw new ValidationError("معاملات غير صالحة", parsed.error.flatten().fieldErrors);
  }
  const params = parsed.data;

  // 2. نطاق الفترة
  const period = getPeriodRange({
    fiscalYear: params.fiscalYear,
    periodType: params.periodType,
  });

  // 3. لو فيه مشروع، تأكد من وجوده
  let projectName: string | null = null;
  if (params.projectId) {
    const project = await prisma.project.findUnique({
      where: { id: params.projectId },
      select: { name: true },
    });
    if (!project) throw new NotFoundError("المشروع غير موجود");
    projectName = project.name;
  }

  // 4. جلب الحركات (افتتاحي + فترة) بالتوازي
  const [openingRows, periodRows] = await Promise.all([
    financialStatementsRepository.getOpeningMovements({
      beforeDate: period.from,
      projectId: params.projectId,
    }),
    financialStatementsRepository.getPeriodMovements({
      from: period.from,
      to: period.to,
      projectId: params.projectId,
    }),
  ]);

  // 5. بناء خريطة الحسابات
  type AccMovement = {
    openingDebit: number;
    openingCredit: number;
    periodDebit: number;
    periodCredit: number;
  };

  const map = new Map<string, AccMovement>();

  const ensure = (id: string): AccMovement => {
    let m = map.get(id);
    if (!m) {
      m = { openingDebit: 0, openingCredit: 0, periodDebit: 0, periodCredit: 0 };
      map.set(id, m);
    }
    return m;
  };

  for (const row of openingRows) {
    const m = ensure(row.accountId);
    const amt = Number(row._sum.amount ?? 0);
    if (row.type === "DEBIT") m.openingDebit += amt;
    else m.openingCredit += amt;
  }

  for (const row of periodRows) {
    const m = ensure(row.accountId);
    const amt = Number(row._sum.amount ?? 0);
    if (row.type === "DEBIT") m.periodDebit += amt;
    else m.periodCredit += amt;
  }

  // 6. جلب بيانات الحسابات
  const ids = Array.from(map.keys());
  const accounts = await financialStatementsRepository.getAccountsByIds(ids);

  // 7. بناء صفوف ميزان المراجعة
  const rows = accounts.map((acc) => {
    const m = map.get(acc.id)!;

    const openingNet = m.openingDebit - m.openingCredit;
    const closingNet = openingNet + m.periodDebit - m.periodCredit;

    return {
      id: acc.id,
      code: acc.code,
      name: acc.name,
      type: acc.type,
      level: acc.level,
      openingDebit: openingNet > 0.005 ? openingNet : 0,
      openingCredit: openingNet < -0.005 ? -openingNet : 0,
      periodDebit: m.periodDebit,
      periodCredit: m.periodCredit,
      closingDebit: closingNet > 0.005 ? closingNet : 0,
      closingCredit: closingNet < -0.005 ? -closingNet : 0,
    };
  });

  // 8. فلترة الحسابات اللي كلها أصفار
  const filteredRows = params.includeZero
    ? rows
    : rows.filter(
        (r) =>
          r.openingDebit > 0 ||
          r.openingCredit > 0 ||
          r.periodDebit > 0 ||
          r.periodCredit > 0 ||
          r.closingDebit > 0 ||
          r.closingCredit > 0
      );

  // 9. الإجماليات
  const totals = filteredRows.reduce(
    (acc, r) => ({
      openingDebit: acc.openingDebit + r.openingDebit,
      openingCredit: acc.openingCredit + r.openingCredit,
      periodDebit: acc.periodDebit + r.periodDebit,
      periodCredit: acc.periodCredit + r.periodCredit,
      closingDebit: acc.closingDebit + r.closingDebit,
      closingCredit: acc.closingCredit + r.closingCredit,
    }),
    {
      openingDebit: 0, openingCredit: 0,
      periodDebit: 0, periodCredit: 0,
      closingDebit: 0, closingCredit: 0,
    }
  );

  // 10. التحقق من التوازن
  const isBalanced = {
    opening: Math.abs(totals.openingDebit - totals.openingCredit) < 0.01,
    period: Math.abs(totals.periodDebit - totals.periodCredit) < 0.01,
    closing: Math.abs(totals.closingDebit - totals.closingCredit) < 0.01,
  };

  return {
    meta: {
      periodLabel: period.label,
      from: period.from.toISOString(),
      to: period.to.toISOString(),
      scope: params.projectId
        ? { type: "project", projectId: params.projectId, projectName: projectName! }
        : { type: "organization" },
      generatedAt: new Date().toISOString(),
    },
    rows: filteredRows,
    totals,
    isBalanced,
  };
},

async getBalanceSheet(rawParams: unknown): Promise<BalanceSheet> {
  // 1. Validation
  const parsed = balanceSheetParamsSchema.safeParse(rawParams);
  if (!parsed.success) {
    throw new ValidationError("معاملات غير صالحة", parsed.error.flatten().fieldErrors);
  }
  const params = parsed.data;

  // 2. حساب تاريخ "كما في"
  const period = getPeriodRange({
    fiscalYear: params.fiscalYear,
    periodType: params.periodType as any,
  });
  const asOfDate = period.to;

  // 3. لو فيه مشروع، تحقق منه
  let projectName: string | null = null;
  if (params.projectId) {
    const project = await prisma.project.findUnique({
      where: { id: params.projectId },
      select: { name: true },
    });
    if (!project) throw new NotFoundError("المشروع غير موجود");
    projectName = project.name;
  }

  // 4. جلب الحركات + الحسابات
  const [movements, accounts] = await Promise.all([
    financialStatementsRepository.getMovementsUpTo({
      asOfDate,
      projectId: params.projectId,
    }),
    financialStatementsRepository.getBalanceSheetAccounts(),
  ]);

  // 5. خريطة الحركات
  const movementsMap = new Map<string, { debit: number; credit: number }>();
  for (const m of movements) {
    const cur = movementsMap.get(m.accountId) ?? { debit: 0, credit: 0 };
    const amt = Number(m._sum.amount ?? 0);
    if (m.type === "DEBIT") cur.debit += amt;
    else cur.credit += amt;
    movementsMap.set(m.accountId, cur);
  }

  // 6. بناء الشجرة
  type Node = {
    id: string; code: string; name: string; parentId: string | null;
    type: string; nature: string; level: number; isLeaf: boolean;
    balance: number; children: Node[];
  };

  const byId = new Map<string, Node>();
  for (const acc of accounts) {
    const m = movementsMap.get(acc.id) ?? { debit: 0, credit: 0 };
    // الرصيد الصافي (مع مراعاة الطبيعة)
    const balance = acc.nature === "DEBIT"
      ? m.debit - m.credit
      : m.credit - m.debit;
    byId.set(acc.id, { ...acc, balance, children: [] });
  }

  const roots: Node[] = [];
  for (const node of byId.values()) {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  // 7. حساب الأرصدة التراكمية
  function computeBalance(node: Node): number {
    if (node.children.length > 0) {
      node.balance = node.children.reduce((s, c) => s + computeBalance(c), 0);
    }
    return node.balance;
  }
  for (const root of roots) computeBalance(root);

  // 8. فلترة الحسابات الصفرية
  function prune(node: Node): Node | null {
    const prunedChildren = node.children.map(prune).filter((n): n is Node => n !== null);
    if (Math.abs(node.balance) < 0.01 && prunedChildren.length === 0) return null;
    return { ...node, children: prunedChildren };
  }

  const pruneIfNeeded = params.includeZero ? (n: Node) => n as Node | null : prune;
  const prunedRoots = roots.map(pruneIfNeeded).filter((n): n is Node => n !== null);

  // 9. تقسيم حسب النوع
  const assetRoots = prunedRoots.filter((r) => r.type === "ASSET");
  const liabilityRoots = prunedRoots.filter((r) => r.type === "LIABILITY");
  const equityRoots = prunedRoots.filter((r) => r.type === "EQUITY");
  const revenueRoots = prunedRoots.filter((r) => r.type === "REVENUE");
  const expenseRoots = prunedRoots.filter((r) => r.type === "EXPENSE");

  // 10. الإجماليات
  const totalAssets = assetRoots.reduce((s, r) => s + r.balance, 0);
  const totalLiabilities = liabilityRoots.reduce((s, r) => s + r.balance, 0);
  const totalEquityRecorded = equityRoots.reduce((s, r) => s + r.balance, 0);

  // ⚠️ مهم: صافي فائض السنة الحالية = الإيرادات - المصروفات (لو مش مقفل)
  const totalRevenue = revenueRoots.reduce((s, r) => s + r.balance, 0);
  const totalExpense = expenseRoots.reduce((s, r) => s + r.balance, 0);
  const currentYearNetIncome = totalRevenue - totalExpense;

  const totalEquity = totalEquityRecorded + currentYearNetIncome;
  const totalLiabilitiesAndEquity = totalLiabilities + totalEquity;

  // 11. تحويل
  const toDto = (n: Node): BalanceSheetAccount => ({
    id: n.id, code: n.code, name: n.name, level: n.level,
    balance: n.balance, children: n.children.map(toDto),
  });

  // 12. النتيجة
  return {
    meta: {
      asOfDate: asOfDate.toISOString(),
      asOfLabel: `كما في ${asOfDate.toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" })}`,
      fiscalYear: params.fiscalYear,
      periodType: params.periodType,
      scope: params.projectId
        ? { type: "project", projectId: params.projectId, projectName: projectName! }
        : { type: "organization" },
      generatedAt: new Date().toISOString(),
    },
    assets: { groups: assetRoots.map(toDto), total: totalAssets },
    liabilities: { groups: liabilityRoots.map(toDto), total: totalLiabilities },
    equity: {
      groups: equityRoots.map(toDto),
      currentYearNetIncome,
      total: totalEquity,
    },
    totals: {
      assets: totalAssets,
      liabilities: totalLiabilities,
      equity: totalEquity,
      liabilitiesAndEquity: totalLiabilitiesAndEquity,
      difference: totalAssets - totalLiabilitiesAndEquity,
    },
    isBalanced: Math.abs(totalAssets - totalLiabilitiesAndEquity) < 0.01,
  };
},
};