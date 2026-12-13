import { prisma } from "@/lib/prisma";

const includeRelations = {
  assetAccount: { select: { id: true, code: true, name: true } },
  depreciationExpenseAccount: { select: { id: true, code: true, name: true } },
  accumulatedDepreciationAccount: { select: { id: true, code: true, name: true } },
  project: { select: { id: true, name: true } },
  createdBy: { select: { id: true, name: true } },
} as const;

export const fixedAssetRepository = {
  async findAll(filters?: { status?: string; category?: string }) {
    return prisma.fixedAsset.findMany({
      where: {
        ...(filters?.status ? { status: filters.status as any } : {}),
        ...(filters?.category ? { category: filters.category } : {}),
      },
      include: includeRelations,
      orderBy: { code: "asc" },
    });
  },

  async findById(id: string) {
    return prisma.fixedAsset.findUnique({
      where: { id },
      include: {
        ...includeRelations,
        depreciations: {
          orderBy: [{ periodYear: "desc" }, { periodMonth: "desc" }],
        },
      },
    });
  },

  async findByCode(code: string) {
    return prisma.fixedAsset.findUnique({ where: { code } });
  },

  async create(data: any) {
    return prisma.fixedAsset.create({ data, include: includeRelations });
  },

  async update(id: string, data: any) {
    return prisma.fixedAsset.update({
      where: { id },
      data,
      include: includeRelations,
    });
  },

  async delete(id: string) {
    return prisma.fixedAsset.delete({ where: { id } });
  },

  async findActiveForDepreciation(asOfDate: Date, assetIds?: string[]) {
    return prisma.fixedAsset.findMany({
      where: {
        status: "ACTIVE",
        depreciationStartDate: { lte: asOfDate },
        ...(assetIds && assetIds.length > 0 ? { id: { in: assetIds } } : {}),
      },
      include: includeRelations,
    });
  },

  async findDepreciation(fixedAssetId: string, periodYear: number, periodMonth: number) {
    return prisma.assetDepreciation.findUnique({
      where: {
        fixedAssetId_periodYear_periodMonth: {
          fixedAssetId,
          periodYear,
          periodMonth,
        },
      },
    });
  },

  async generateAssetCode(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await prisma.fixedAsset.count({
      where: { code: { startsWith: `AST/${year}/` } },
    });
    return `AST/${year}/${String(count + 1).padStart(4, "0")}`;
  },

  // الحسابات البنكية/الأصول لشجرة الحسابات
  async getFixedAssetAccounts() {
    return prisma.accountChart.findMany({
      where: {
        isActive: true,
        isLeaf: true,
        type: "ASSET",
      },
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    });
  },

  async getDepreciationExpenseAccounts() {
    return prisma.accountChart.findMany({
      where: {
        isActive: true,
        isLeaf: true,
        type: "EXPENSE",
        OR: [
          { code: { startsWith: "54" } },       // 54 — إهلاك الأصول
          { name: { contains: "إهلاك", mode: "insensitive" } },
        ],
      },
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    });
  },

  async getAccumulatedDepreciationAccounts() {
    return prisma.accountChart.findMany({
      where: {
        isActive: true,
        type: "ASSET",
        OR: [
          { code: { startsWith: "129" } },      // 1290 — مجمع إهلاك
          { name: { contains: "مجمع إهلاك", mode: "insensitive" } },
        ],
      },
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    });
  },
};