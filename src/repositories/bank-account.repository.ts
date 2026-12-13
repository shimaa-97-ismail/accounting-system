import { prisma } from "@/lib/prisma";
import { computeBalance } from "@/lib/account-balance";

export const bankAccountRepository = {
  async findAll(filters?: { accountType?: string; status?: string }) {
    const accounts = await prisma.bankAccount.findMany({
      where: {
        ...(filters?.accountType ? { accountType: filters.accountType as any } : {}),
        ...(filters?.status ? { status: filters.status as any } : {}),
      },
      include: {
        chartAccount: {
          select: {
            id: true,
            code: true,
            name: true,
            nature: true,
            openingBalance: true,
            debitTotal: true,
            creditTotal: true,
            isLeaf: true,
          },
        },
      },
      orderBy: [{ accountType: "asc" }, { name: "asc" }],
    });

    return accounts.map((a) => ({
      ...a,
      openingBalance: Number(a.openingBalance),
      maxCashLimit: a.maxCashLimit ? Number(a.maxCashLimit) : null,
      currentBalance: computeBalance(a.chartAccount),
    }));
  },

  async findById(id: string) {
    const account = await prisma.bankAccount.findUnique({
      where: { id },
      include: {
        chartAccount: {
          select: {
            id: true,
            code: true,
            name: true,
            nature: true,
            openingBalance: true,
            debitTotal: true,
            creditTotal: true,
            isLeaf: true,
          },
        },
      },
    });

    if (!account) return null;

    return {
      ...account,
      openingBalance: Number(account.openingBalance),
      maxCashLimit: account.maxCashLimit ? Number(account.maxCashLimit) : null,
      currentBalance: computeBalance(account.chartAccount),
    };
  },

  async findByChartAccountId(chartAccountId: string) {
    return prisma.bankAccount.findUnique({
      where: { chartAccountId },
    });
  },

  /**
   * ✅ الحسابات المتاحة للربط في شجرة الحسابات
   * - ASSET طرفية
   * - تحت 1101 (نقدية) أو 1102 (بنوك) أو أي حساب اسمه نقدية/بنك/صندوق
   * - غير مرتبطة بحساب بنكي آخر
   */
  async getAvailableChartAccounts(accountType: "BANK" | "CASH") {
    const linkedAccounts = await prisma.bankAccount.findMany({
      select: { chartAccountId: true },
    });
    const linkedIds = linkedAccounts.map((a) => a.chartAccountId);

    // فلتر حسب النوع
    const codePrefix = accountType === "BANK" ? "1102" : "1101";

    return prisma.accountChart.findMany({
      where: {
        isActive: true,
        isLeaf: true,
        type: "ASSET",
        id: { notIn: linkedIds },
        OR: [
          { code: { startsWith: codePrefix } },
          {
            AND: [
              { name: { contains: accountType === "BANK" ? "بنك" : "صندوق", mode: "insensitive" } },
            ],
          },
        ],
      },
      select: {
        id: true, code: true, name: true, level: true,
      },
      orderBy: { code: "asc" },
    });
  },

  async create(data: any) {
    return prisma.bankAccount.create({ data });
  },

  async update(id: string, data: any) {
    return prisma.bankAccount.update({ where: { id }, data });
  },

  async delete(id: string) {
    return prisma.bankAccount.delete({ where: { id } });
  },
};