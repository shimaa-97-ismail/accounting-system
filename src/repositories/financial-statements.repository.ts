import { prisma } from "@/lib/prisma";

export const financialStatementsRepository = {
  /**
   * يجيب كل الحسابات من نوع REVENUE و EXPENSE
   * مع شجرة parent/children
   */
  async getRevenueAndExpenseAccounts() {
    return prisma.accountChart.findMany({
      where: {
        type: { in: ["REVENUE", "EXPENSE"] },
        isActive: true,
      },
      select: {
        id: true,
        code: true,
        name: true,
        parentId: true,
        type: true,
        nature: true,
        level: true,
        isLeaf: true,
      },
      orderBy: { code: "asc" },
    });
  },

  /**
   * يجمع حركات كل حساب في فترة، للقيود المرحّلة فقط
   */
  async getMovements(params: {
    from: Date;
    to: Date;
    projectId?: string;
  }) {
    return prisma.journalEntryLine.groupBy({
      by: ["accountId", "type"],
      where: {
        journalEntry: {
          status: "POSTED",
          date: {
            gte: params.from,
            lte: params.to,
          },
          ...(params.projectId ? { projectId: params.projectId } : {}),
        },
      },
      _sum: { amount: true },
    });
  },
 /**
   * ميزان المراجعة: الرصيد الافتتاحي = كل الحركات قبل بداية الفترة
   */
  async getOpeningMovements(params: {
    beforeDate: Date;
    projectId?: string;
  }) {
    return prisma.journalEntryLine.groupBy({
      by: ["accountId", "type"],
      where: {
        journalEntry: {
          status: "POSTED",
          date: { lt: params.beforeDate },
          ...(params.projectId ? { projectId: params.projectId } : {}),
        },
      },
      _sum: { amount: true },
    });
  },

  /**
   * ميزان المراجعة: حركة الفترة = كل الحركات في [from, to]
   */
  async getPeriodMovements(params: {
    from: Date;
    to: Date;
    projectId?: string;
  }) {
    return prisma.journalEntryLine.groupBy({
      by: ["accountId", "type"],
      where: {
        journalEntry: {
          status: "POSTED",
          date: { gte: params.from, lte: params.to },
          ...(params.projectId ? { projectId: params.projectId } : {}),
        },
      },
      _sum: { amount: true },
    });
  },

  async getAccountsByIds(ids: string[]) {
    return prisma.accountChart.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        code: true,
        name: true,
        type: true,
        nature: true,
        level: true,
      },
      orderBy: { code: "asc" },
    });
  },
// أضف داخل financialStatementsRepository:

/**
 * المركز المالي: كل الحركات حتى تاريخ معين
 */
async getMovementsUpTo(params: {
  asOfDate: Date;
  projectId?: string;
}) {
  return prisma.journalEntryLine.groupBy({
    by: ["accountId", "type"],
    where: {
      journalEntry: {
        status: "POSTED",
        date: { lte: params.asOfDate },
        ...(params.projectId ? { projectId: params.projectId } : {}),
      },
    },
    _sum: { amount: true },
  });
},

/**
 * الحسابات المستخدمة في المركز المالي (كل الأنواع)
 */
async getBalanceSheetAccounts() {
  return prisma.accountChart.findMany({
    where: { isActive: true },
    select: {
      id: true,
      code: true,
      name: true,
      parentId: true,
      type: true,
      nature: true,
      level: true,
      isLeaf: true,
    },
    orderBy: { code: "asc" },
  });
},
};