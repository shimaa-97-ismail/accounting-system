import { prisma } from "@/lib/prisma";
function computeAdjusted(params: {
  bookClosingBalance: number;
  bankClosingBalance: number;
  items: Array<{ side: "BANK" | "BOOK"; direction: "ADD" | "SUBTRACT"; amount: number }>;
}) {
  let bankAdj = params.bankClosingBalance;
  let bookAdj = params.bookClosingBalance;

  const items = params.items ?? [];

  for (const it of items) {
    const delta = it.direction === "ADD" ? it.amount : -it.amount;
    if (it.side === "BANK") bankAdj += delta;
    else bookAdj += delta;
  }

  // ✅ تقريب لـ 2 decimal لتجنب floating point
  bankAdj = Math.round(bankAdj * 100) / 100;
  bookAdj = Math.round(bookAdj * 100) / 100;

  return {
    adjustedBankBalance: bankAdj,
    adjustedBookBalance: bookAdj,
    // ✅ فرق أقل من 0.01 = متوازنة
    isBalanced: Math.abs(bankAdj - bookAdj) < 0.01,
  };
}
export const bankReconciliationRepository = {
  async findById(id: string) {
    return prisma.bankReconciliation.findUnique({
      where: { id },
      include: {
        account: { select: { id: true, code: true, name: true } },
        createdBy: { select: { id: true, name: true } },
        // items: { orderBy: { createdAt: "asc" } },
        items: true,
      },
    });
  },
  async getById(id: string) {
  const rec = await bankReconciliationRepository.findById(id);
  if (!rec) throw new NotFoundError("التسوية غير موجودة");
  return rec;
},

  async findAll(filters?: { accountId?: string; fiscalYear?: number }) {
    return prisma.bankReconciliation.findMany({
      where: {
        ...(filters?.accountId ? { accountId: filters.accountId } : {}),
        ...(filters?.fiscalYear ? { fiscalYear: filters.fiscalYear } : {}),
      },
      include: {
        account: { select: { id: true, code: true, name: true } },
        createdBy: { select: { id: true, name: true } },
        _count: { select: { items: true } },
      },
      orderBy: [{ fiscalYear: "desc" }, { createdAt: "desc" }],
    });
  },

  // async create(data: {
  //   accountId: string;
  //   fiscalYear: number;
  //   periodType: string;
  //   fromDate: Date;
  //   toDate: Date;
  //   bookOpeningBalance: number;
  //   bookClosingBalance: number;
  //   bankClosingBalance: number;
  //   adjustedBookBalance: number;
  //   adjustedBankBalance: number;
  //   isBalanced: boolean;
  //   notes?: string;
  //   createdById: string;
    
  //   items: Array<{
  //     side: "BANK" | "BOOK";
  //     type: any;
  //     direction: "ADD" | "SUBTRACT";
  //     description: string;
  //     amount: number;
  //     reference?: string;
  //     itemDate?: Date;
  //   }>;
  // }) {
  //     const diff = Math.abs(data.adjustedBankBalance - data.adjustedBookBalance);
  // const isBalanced = diff < 0.01;

  //   return prisma.bankReconciliation.create({
  //     data: {
  //       ...data,
  //       status: data.isBalanced ? "COMPLETED" : "DRAFT",
  //       completedAt: data.isBalanced ? new Date() : null,
  //       items: { create: data.items },
  //     },
  //     include: {
  //       account: { select: { id: true, code: true, name: true } },
  //       items: true,
  //     },
  //   });
  // },


  async create(data: {
  accountId: string;
  fiscalYear: number;
  periodType: string;
  fromDate: Date;
  toDate: Date;
  bookOpeningBalance: number;
  bookClosingBalance: number;
  bankClosingBalance: number;
  adjustedBookBalance: number;
  adjustedBankBalance: number;
  isBalanced: boolean;
  notes?: string;
  createdById: string;
  items: Array<{
    side: "BANK" | "BOOK";
    type: any;
    direction: "ADD" | "SUBTRACT";
    description: string;
    amount: number;
    reference?: string;
    itemDate?: Date;
  }>;
}) {
  // ✅ افصل items من باقي البيانات
  const { items, ...rest } = data;
 console.log("[REPO CREATE] items:", items);
  console.log("[REPO CREATE] items.length:", items?.length);
  
  const diff = Math.abs(data.adjustedBankBalance - data.adjustedBookBalance);
  const isBalanced = diff < 0.01;

  return prisma.bankReconciliation.create({
    data: {
      ...rest,                                    // ← بدون items
      status: isBalanced ? "COMPLETED" : "DRAFT",
      completedAt: isBalanced ? new Date() : null,
      items: { create: items },                   // ← items هنا فقط
    },
    include: {
      account: { select: { id: true, code: true, name: true } },
      items: true,
    },
  });
},
  async delete(id: string) {
    return prisma.bankReconciliation.delete({ where: { id } });
  },

  /**
   * حساب رصيد الدفاتر للحساب البنكي في فترة
   * = openingBalance + (كل الحركات قبل fromDate) + (حركات [fromDate, toDate])
   */
  async getBookBalance(accountId: string, fromDate: Date, toDate: Date, projectId?: string) {
    const account = await prisma.accountChart.findUnique({
      where: { id: accountId },
      select: { openingBalance: true, nature: true },
    });
    if (!account) throw new Error("الحساب غير موجود");

    // الحركات قبل بداية الفترة (للرصيد الافتتاحي)
    const beforeRows = await prisma.journalEntryLine.groupBy({
      by: ["type"],
      where: {
        accountId,
        journalEntry: {
          status: "POSTED",
          date: { lt: fromDate },
          ...(projectId ? { projectId } : {}),
        },
      },
      _sum: { amount: true },
    });

    // الحركات خلال الفترة
    const periodRows = await prisma.journalEntryLine.groupBy({
      by: ["type"],
      where: {
        accountId,
        journalEntry: {
          status: "POSTED",
          date: { gte: fromDate, lte: toDate },
          ...(projectId ? { projectId } : {}),
        },
      },
      _sum: { amount: true },
    });

    const sumRows = (rows: typeof beforeRows) => {
      let debit = 0, credit = 0;
      for (const r of rows) {
        const amt = Number(r._sum.amount ?? 0);
        if (r.type === "DEBIT") debit += amt;
        else credit += amt;
      }
      return { debit, credit };
    };

    const opening = Number(account.openingBalance ?? 0);
    const before = sumRows(beforeRows);
    const period = sumRows(periodRows);

    const netFactor = account.nature === "DEBIT" ? 1 : -1;

    const bookOpeningBalance =
      opening + netFactor * (before.debit - before.credit);
    const bookClosingBalance =
      bookOpeningBalance + netFactor * (period.debit - period.credit);

    return { bookOpeningBalance, bookClosingBalance };
  },

  /**
   * قائمة الحسابات البنكية (leaves من نوع ASSET تحت البنوك)
   */
  async getBankAccounts() {
    return prisma.accountChart.findMany({
      where: {
        isActive: true,
        isLeaf: true,
        type: "ASSET",
        OR: [
          { name: { contains: "بنك", mode: "insensitive" } },
          { code: { startsWith: "1102" } },
        ],
      },
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    });
  },
};