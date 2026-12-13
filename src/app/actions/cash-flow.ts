"use server";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import { AppError } from "@/lib/error";
import { getPeriodRange } from "@/lib/periods";
import { cashFlowParamsSchema } from "@/lib/validations/financial-statements";
import type {
  CashFlowStatement,
  CashFlowSection,
  CashFlowLine,
  CashFlowCategory,
} from "@/types/financial-statements";

export async function getCashFlowStatementAction(rawParams: unknown) {
  try {
    await requireUser();

    // ============ 1. التحقق من المدخلات ============
    const parsed = cashFlowParamsSchema.safeParse(rawParams);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0].message,
      };
    }
    const params = parsed.data;

    // ============ 2. الفترة ============
    const period = getPeriodRange({
      fiscalYear: params.fiscalYear,
      periodType: params.periodType as any,
    });

    // ============ 3. المشروع (اختياري) ============
    let projectName: string | null = null;
    if (params.projectId) {
      const project = await prisma.project.findUnique({
        where: { id: params.projectId },
        select: { name: true },
      });
      if (!project) {
        return { ok: false as const, error: "المشروع غير موجود" };
      }
      projectName = project.name;
    }

    // ============ 4. جلب التصنيفات ============
    const mappings = await prisma.cashFlowAccountMapping.findMany({
      where: {
        OR: [
          { fiscalYear: params.fiscalYear },
          { fiscalYear: null },
        ],
      },
    });

    // أولوية للسنة المحددة (تتجاوز الافتراضي null)
    const categoryByAccount = new Map<string, CashFlowCategory>();
    for (const m of mappings) {
      if (m.fiscalYear === null) {
        categoryByAccount.set(m.accountId, m.category);
      }
    }
    for (const m of mappings) {
      if (m.fiscalYear === params.fiscalYear) {
        categoryByAccount.set(m.accountId, m.category);
      }
    }

    if (categoryByAccount.size === 0) {
      return {
        ok: false as const,
        error: "لم يتم تصنيف أي حساب. راجع إعدادات تصنيف التدفقات النقدية.",
      };
    }

    // ============ 5. جلب كل الحسابات (للتصنيف الاحتياطي) ============
    const allAccounts = await prisma.accountChart.findMany({
      where: { isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        type: true,
        parentId: true,
        level: true,
      },
    });
    const accountById = new Map(allAccounts.map((a) => [a.id, a]));

    // ============ 6. الحسابات النقدية ============
    const cashAccountIds = Array.from(categoryByAccount.entries())
      .filter(([_, cat]) => cat === "CASH")
      .map(([id]) => id);

    if (cashAccountIds.length === 0) {
      return {
        ok: false as const,
        error: "لم يتم تصنيف أي حساب كحساب نقدي. راجع إعدادات التصنيف.",
      };
    }
    const cashAccountIdSet = new Set(cashAccountIds);

    // ============ 7. دالة تصنيف حساب (مع fallback للأب) ============
    function classifyAccount(accountId: string): CashFlowCategory {
      // مباشرة
      const direct = categoryByAccount.get(accountId);
      if (direct) return direct;

      // اطلع لأعلى أب عنده تصنيف
      let currentId = accountById.get(accountId)?.parentId ?? null;
      const visited = new Set<string>();
      while (currentId && !visited.has(currentId)) {
        visited.add(currentId);
        const parentCat = categoryByAccount.get(currentId);
        if (parentCat) return parentCat;
        currentId = accountById.get(currentId)?.parentId ?? null;
      }

      // افتراضي
      return "OPERATING";
    }

    // ============ 8. النقدية الافتتاحية ============
    const openingRows = await prisma.journalEntryLine.groupBy({
      by: ["type"],
      where: {
        accountId: { in: cashAccountIds },
        journalEntry: {
          status: "POSTED",
          date: { lt: period.from },
          ...(params.projectId ? { projectId: params.projectId } : {}),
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
    const openingCash = openingDebit - openingCredit;

    // ============ 9. القيود النقدية في الفترة ============
    const entries = await prisma.journalEntry.findMany({
      where: {
        status: "POSTED",
        date: { gte: period.from, lte: period.to },
        ...(params.projectId ? { projectId: params.projectId } : {}),
        lines: { some: { accountId: { in: cashAccountIds } } },
      },
      include: {
        lines: {
          include: {
            account: {
              select: { id: true, code: true, name: true, type: true, parentId: true, level: true },
            },
          },
        },
      },
    });

    // ============ 10. تحليل كل قيد ============
    const activityLines: Record<
      "OPERATING" | "INVESTING" | "FINANCING",
      Map<string, CashFlowLine>
    > = {
      OPERATING: new Map(),
      INVESTING: new Map(),
      FINANCING: new Map(),
    };

    for (const entry of entries) {
      const cashLines = entry.lines.filter((l) => cashAccountIdSet.has(l.accountId));
      const nonCashLines = entry.lines.filter((l) => !cashAccountIdSet.has(l.accountId));

      if (cashLines.length === 0) continue;

      // صافي التغير النقدي للقيد: مدين - دائن
      let netCashChange = 0;
      for (const cl of cashLines) {
        const amt = Number(cl.amount);
        if (cl.type === "DEBIT") netCashChange += amt;
        else netCashChange -= amt;
      }
      if (Math.abs(netCashChange) < 0.01) continue;

      // إجمالي المبالغ غير النقدية (للتوزيع بنسب)
      let totalNonCash = 0;
      for (const nl of nonCashLines) {
        totalNonCash += Number(nl.amount);
      }
      if (totalNonCash < 0.01) continue;

      // وزّع التغير النقدي على السطور غير النقدية
      for (const nl of nonCashLines) {
        const lineAmt = Number(nl.amount);
        const share = lineAmt / totalNonCash;
        const contribution = netCashChange * share;

        if (Math.abs(contribution) < 0.01) continue;

        const account = accountById.get(nl.accountId);
        if (!account) continue;

        const category = classifyAccount(account.id);

        // تجاهل النقدي والغير نقدي
        if (category === "CASH" || category === "NON_CASH") continue;

        // ✅ أضف للـ section المناسب
        const section = activityLines[category as "OPERATING" | "INVESTING" | "FINANCING"];
        const prev = section.get(account.id);
        if (prev) {
          prev.amount += contribution;
        } else {
          section.set(account.id, {
            accountId: account.id,
            code: account.code,
            name: account.name,
            amount: contribution,
          });
        }
      }
    }

    // ============ 11. بناء الأقسام ============
    function buildSection(
      category: "OPERATING" | "INVESTING" | "FINANCING"
    ): CashFlowSection {
      const lines = Array.from(activityLines[category].values())
        .filter((l) => Math.abs(l.amount) > 0.005)
        .sort((a, b) => a.code.localeCompare(b.code));
      const total = lines.reduce((s, l) => s + l.amount, 0);
      return { category, lines, total };
    }

    const operating = buildSection("OPERATING");
    const investing = buildSection("INVESTING");
    const financing = buildSection("FINANCING");

    const netChange = operating.total + investing.total + financing.total;
    const closingCash = openingCash + netChange;

    // ============ 12. التحقق من الاتساق ============
    const actualClosingRows = await prisma.journalEntryLine.groupBy({
      by: ["type"],
      where: {
        accountId: { in: cashAccountIds },
        journalEntry: {
          status: "POSTED",
          date: { lte: period.to },
          ...(params.projectId ? { projectId: params.projectId } : {}),
        },
      },
      _sum: { amount: true },
    });

    let closingDebit = 0;
    let closingCredit = 0;
    for (const r of actualClosingRows) {
      const amt = Number(r._sum.amount ?? 0);
      if (r.type === "DEBIT") closingDebit += amt;
      else closingCredit += amt;
    }
    const actualClosingCash = closingDebit - closingCredit;
    const isConsistent = Math.abs(closingCash - actualClosingCash) < 0.01;

    // ============ 13. النتيجة ============
    const statement: CashFlowStatement = {
      meta: {
        periodLabel: period.label,
        from: period.from.toISOString(),
        to: period.to.toISOString(),
        scope: params.projectId
          ? { type: "project", projectId: params.projectId, projectName: projectName! }
          : { type: "organization" },
        generatedAt: new Date().toISOString(),
      },
      openingCash,
      operating,
      investing,
      financing,
      netChange,
      closingCash,
      isConsistent,
    };

    return { ok: true as const, data: statement };
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false as const, error: error.message };
    }
    console.error("[getCashFlowStatementAction]", error);
    return { ok: false as const, error: "خطأ داخلي في توليد التقرير" };
  }
}