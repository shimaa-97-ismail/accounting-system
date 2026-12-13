import { fixedAssetRepository } from "@/repositories/fixed-asset.repository";
import {
  createFixedAssetSchema,
  updateFixedAssetSchema,
  runDepreciationSchema,
} from "../lib/validations/fixed-assets";
import { calculateMonthlyDepreciation, isMonthAlreadyDepreciated } from "@/lib/depreciation";
import { getPeriodRange } from "@/lib/periods";
import { prisma } from "@/lib/prisma";
import { ValidationError, NotFoundError, ForbiddenError, ConflictError } from "@/lib/error";

export const fixedAssetService = {
  async getPaymentAccounts() {
    return prisma.accountChart.findMany({
      where: {
        isActive: true,
        isLeaf: true,
        OR: [
          { code: { startsWith: "1101" } },
          { code: { startsWith: "1102" } },
          { code: { startsWith: "2101" } },
        ],
      },
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    });
  },

  async list(filters?: { status?: string; category?: string }) {
    return fixedAssetRepository.findAll(filters);
  },

  async getById(id: string) {
    const asset = await fixedAssetRepository.findById(id);
    if (!asset) throw new NotFoundError("الأصل غير موجود");
    return asset;
  },

  // ✅ create الصح — بس إنشاء أصل + قيد شراء
  async create(input: unknown, userId: string) {
    const parsed = createFixedAssetSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("بيانات غير صالحة", parsed.error.flatten().fieldErrors);
    }
    const data = parsed.data;

    // تحقق من تكرار الكود
    const existing = await fixedAssetRepository.findByCode(data.code);
    if (existing) throw new ConflictError("كود الأصل مستخدم بالفعل");

    // تحقق: salvageValue <= purchaseCost
    if (data.salvageValue > data.purchaseCost) {
      throw new ValidationError("قيمة الإنقاذ لا يمكن أن تتجاوز تكلفة الشراء");
    }

    // ✅ افصل createPurchaseEntry
    const { createPurchaseEntry, ...assetData } = data;

    return prisma.$transaction(async (tx) => {
      // 1. إنشاء الأصل
      const asset = await tx.fixedAsset.create({
        data: {
          ...assetData,
          purchaseDate: new Date(assetData.purchaseDate),
          depreciationStartDate: new Date(assetData.depreciationStartDate),
          createdById: userId,
        },
      });

      // 2. إنشاء قيد الشراء (اختياري)
      if (createPurchaseEntry && assetData.paymentAccountId) {
        const year = new Date(assetData.purchaseDate).getFullYear();
        const prefix = `JE/${year}/`;

        // ✅ max بدل count
        const lastEntry = await tx.journalEntry.findFirst({
          where: { entryNumber: { startsWith: prefix } },
          orderBy: { entryNumber: "desc" },
          select: { entryNumber: true },
        });

        let nextNumber = 1;
        if (lastEntry) {
          const lastNumberStr = lastEntry.entryNumber.replace(prefix, "");
          const lastNumber = parseInt(lastNumberStr, 10);
          if (!isNaN(lastNumber)) nextNumber = lastNumber + 1;
        }

        const entryNumber = `${prefix}${String(nextNumber).padStart(4, "0")}`;

        await tx.journalEntry.create({
          data: {
            entryNumber,
            date: new Date(assetData.purchaseDate),
            description: `شراء أصل ثابت: ${assetData.name}`,
            documentNumber: assetData.purchaseInvoiceNo,
            documentType: "INVOICE",
            status: "POSTED",
            postedAt: new Date(),
            createdById: userId,
            reviewedById: userId,
            reviewedAt: new Date(),
            projectId: assetData.projectId,
            lines: {
              create: [
                {
                  accountId: assetData.assetAccountId,
                  type: "DEBIT",
                  amount: assetData.purchaseCost,
                  description: `شراء ${assetData.name}`,
                },
                {
                  accountId: assetData.paymentAccountId,
                  type: "CREDIT",
                  amount: assetData.purchaseCost,
                  description: `دفع ثمن ${assetData.name}`,
                },
              ],
            },
          },
        });

        // ✅ تحديث أرصدة الحسابات
        const linesToUpdate = [
          { accountId: assetData.assetAccountId, type: "DEBIT" as const, amount: assetData.purchaseCost },
          { accountId: assetData.paymentAccountId, type: "CREDIT" as const, amount: assetData.purchaseCost },
        ];

        for (const line of linesToUpdate) {
          let currentId: string | null = line.accountId;
          const visited = new Set<string>();

          while (currentId && !visited.has(currentId)) {
            visited.add(currentId);

            const acc = await tx.accountChart.findUnique({
              where: { id: currentId },
              select: { parentId: true },
            });
            if (!acc) break;

            await tx.accountChart.update({
              where: { id: currentId },
              data: {
                debitTotal: {
                  increment: line.type === "DEBIT" ? line.amount : 0,
                },
                creditTotal: {
                  increment: line.type === "CREDIT" ? line.amount : 0,
                },
              },
            });

            currentId = acc.parentId;
          }
        }
      }

      return asset;
    });
  },

  async update(id: string, input: unknown) {
    const parsed = updateFixedAssetSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("بيانات غير صالحة", parsed.error.flatten().fieldErrors);
    }

    const asset = await this.getById(id);
    if (asset.status === "DISPOSED") {
      throw new ForbiddenError("لا يمكن تعديل أصل مُباع");
    }

    const updateData: any = { ...parsed.data };
    if (parsed.data.purchaseDate) {
      updateData.purchaseDate = new Date(parsed.data.purchaseDate);
    }
    if (parsed.data.depreciationStartDate) {
      updateData.depreciationStartDate = new Date(parsed.data.depreciationStartDate);
    }

    return fixedAssetRepository.update(id, updateData);
  },

  async delete(id: string) {
    const asset = await this.getById(id);
    if (asset.accumulatedDepreciation > 0) {
      throw new ForbiddenError("لا يمكن حذف أصل تم إهلاكه");
    }
    return fixedAssetRepository.delete(id);
  },

  // ✅ runDepreciation — max قبل الـ loop + nextNumber++
  async runDepreciation(rawInput: unknown, userId: string) {
    const parsed = runDepreciationSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError("بيانات غير صالحة", parsed.error.flatten().fieldErrors);
    }
    const params = parsed.data;

    // حساب الفترة
    const period = getPeriodRange({
      fiscalYear: params.fiscalYear,
      periodType: params.periodType as any,
    });

    // جلب الأصول النشطة
    const assets = await fixedAssetRepository.findActiveForDepreciation(
      period.to,
      params.assetIds
    );

    // ✅ تحديد الشهور المطلوبة
    const months: { year: number; month: number }[] = [];
    const cursor = new Date(period.from.getFullYear(), period.from.getMonth(), 1);
    const endCursor = new Date(period.to.getFullYear(), period.to.getMonth(), 1);

    while (cursor <= endCursor) {
      months.push({ year: cursor.getFullYear(), month: cursor.getMonth() + 1 });
      cursor.setMonth(cursor.getMonth() + 1);
    }

    const results: Array<{
      assetId: string;
      assetCode: string;
      assetName: string;
      periodYear: number;
      periodMonth: number;
      openingBookValue: number;
      depreciationAmount: number;
      closingBookValue: number;
    }> = [];

    for (const asset of assets) {
      const purchaseCost = Number(asset.purchaseCost);
      const salvage = Number(asset.salvageValue);
      const accumulatedStart = Number(asset.accumulatedDepreciation);

      if (purchaseCost - accumulatedStart <= salvage + 0.01) continue;

      let accumulated = accumulatedStart;
      let lastDepDate = asset.lastDepreciationDate;

      for (const m of months) {
        const startDate = new Date(asset.depreciationStartDate);
        const monthStart = new Date(m.year, m.month - 1, 1);
        if (monthStart < new Date(startDate.getFullYear(), startDate.getMonth(), 1)) continue;

        if (isMonthAlreadyDepreciated({
          lastDepreciationDate: lastDepDate,
          periodYear: m.year,
          periodMonth: m.month,
        })) continue;

        if (!params.dryRun) {
          const existing = await fixedAssetRepository.findDepreciation(asset.id, m.year, m.month);
          if (existing) continue;
        }

        const openingBookValue = purchaseCost - accumulated;

        let amount = calculateMonthlyDepreciation({
          method: asset.depreciationMethod,
          purchaseCost,
          salvageValue: salvage,
          usefulLifeMonths: asset.usefulLifeMonths,
          accumulatedDepreciation: accumulated,
          decliningRate: asset.decliningRate ? Number(asset.decliningRate) : null,
        });

        amount = Math.round(amount * 100) / 100;

        if (amount <= 0.01) break;

        accumulated = Math.round((accumulated + amount) * 100) / 100;
        const closingBookValue = Math.round((purchaseCost - accumulated) * 100) / 100;

        results.push({
          assetId: asset.id,
          assetCode: asset.code,
          assetName: asset.name,
          periodYear: m.year,
          periodMonth: m.month,
          openingBookValue,
          depreciationAmount: amount,
          closingBookValue,
        });

        lastDepDate = new Date(m.year, m.month - 1, 1);
      }
    }

    // dryRun
    if (params.dryRun) {
      return {
        dryRun: true,
        periodLabel: period.label,
        results,
        totalDepreciation: results.reduce((s, r) => s + r.depreciationAmount, 0),
      };
    }

    // ✅ الحفظ الفعلي
    const created: AssetDepreciationDTO[] = [];

    await prisma.$transaction(async (tx) => {
      // ✅ max مرة واحدة قبل الـ loop
      const year = results[0]?.periodYear ?? new Date().getFullYear();
      const prefix = `JE/${year}/`;

      const lastEntry = await tx.journalEntry.findFirst({
        where: { entryNumber: { startsWith: prefix } },
        orderBy: { entryNumber: "desc" },
        select: { entryNumber: true },
      });

      let nextNumber = 1;
      if (lastEntry) {
        const lastNumberStr = lastEntry.entryNumber.replace(prefix, "");
        const lastNumber = parseInt(lastNumberStr, 10);
        if (!isNaN(lastNumber)) nextNumber = lastNumber + 1;
      }

      // 1. قيد لكل شهر
      for (const r of results) {
        const asset = assets.find((a) => a.id === r.assetId)!;

        // ✅ nextNumber++ جوه الـ loop
        const entryNumber = `${prefix}${String(nextNumber).padStart(4, "0")}`;
        nextNumber++;

        const entryDate = new Date(r.periodYear, r.periodMonth, 0);

        const entry = await tx.journalEntry.create({
          data: {
            entryNumber,
            date: entryDate,
            description: `إهلاك ${asset.name} — ${r.periodMonth}/${r.periodYear}`,
            documentType: "OTHER",
            status: "POSTED",
            postedAt: new Date(),
            reviewedById: userId,
            reviewedAt: new Date(),
            createdById: userId,
            projectId: asset.projectId,
            lines: {
              create: [
                {
                  accountId: asset.depreciationExpenseAccountId,
                  type: "DEBIT",
                  amount: r.depreciationAmount,
                  description: `إهلاك ${asset.code}`,
                },
                {
                  accountId: asset.accumulatedDepreciationAccountId,
                  type: "CREDIT",
                  amount: r.depreciationAmount,
                  description: `إهلاك ${asset.code}`,
                },
              ],
            },
          },
        });

        // ✅ تحديث الأرصدة
        const linesToUpdate = [
          { accountId: asset.depreciationExpenseAccountId, type: "DEBIT" as const, amount: r.depreciationAmount },
          { accountId: asset.accumulatedDepreciationAccountId, type: "CREDIT" as const, amount: r.depreciationAmount },
        ];

        for (const line of linesToUpdate) {
          let currentId: string | null = line.accountId;
          const visited = new Set<string>();

          while (currentId && !visited.has(currentId)) {
            visited.add(currentId);

            const acc = await tx.accountChart.findUnique({
              where: { id: currentId },
              select: { parentId: true },
            });
            if (!acc) break;

            await tx.accountChart.update({
              where: { id: currentId },
              data: {
                debitTotal: { increment: line.type === "DEBIT" ? line.amount : 0 },
                creditTotal: { increment: line.type === "CREDIT" ? line.amount : 0 },
              },
            });

            currentId = acc.parentId;
          }
        }

        const dep = await tx.assetDepreciation.create({
          data: {
            fixedAssetId: r.assetId,
            periodYear: r.periodYear,
            periodMonth: r.periodMonth,
            openingBookValue: r.openingBookValue,
            depreciationAmount: r.depreciationAmount,
            accumulatedAfter: r.openingBookValue - r.closingBookValue + Number(asset.accumulatedDepreciation),
            closingBookValue: r.closingBookValue,
            journalEntryId: entry.id,
          },
        });

        created.push({
          ...dep,
          openingBookValue: Number(dep.openingBookValue),
          depreciationAmount: Number(dep.depreciationAmount),
          accumulatedAfter: Number(dep.accumulatedAfter),
          closingBookValue: Number(dep.closingBookValue),
          createdAt: dep.createdAt.toISOString(),
        } as AssetDepreciationDTO);
      }

      // 2. تحديث الأصول
      const assetUpdates = new Map<string, { accumulated: number; lastDate: Date }>();
      for (const r of results) {
        const prev = assetUpdates.get(r.assetId) ?? { accumulated: 0, lastDate: new Date(0) };
        assetUpdates.set(r.assetId, {
          accumulated: prev.accumulated + r.depreciationAmount,
          lastDate: new Date(r.periodYear, r.periodMonth - 1, 1),
        });
      }

      for (const [assetId, upd] of assetUpdates) {
        const asset = assets.find((a) => a.id === assetId)!;
        const newAccumulated = Number(asset.accumulatedDepreciation) + upd.accumulated;
        const purchaseCost = Number(asset.purchaseCost);
        const salvage = Number(asset.salvageValue);

        const isFullyDepreciated = purchaseCost - newAccumulated <= salvage + 0.01;

        await tx.fixedAsset.update({
          where: { id: assetId },
          data: {
            accumulatedDepreciation: newAccumulated,
            lastDepreciationDate: upd.lastDate,
            status: isFullyDepreciated ? "FULLY_DEPRECIATED" : "ACTIVE",
          },
        });
      }
    });

    return {
      dryRun: false,
      periodLabel: period.label,
      results,
      totalDepreciation: results.reduce((s, r) => s + r.depreciationAmount, 0),
      createdCount: created.length,
    };
  },

  async getAccounts() {
    const [assets, expenses, accumulated, payments] = await Promise.all([
      fixedAssetRepository.getFixedAssetAccounts(),
      fixedAssetRepository.getDepreciationExpenseAccounts(),
      fixedAssetRepository.getAccumulatedDepreciationAccounts(),
      this.getPaymentAccounts(),
    ]);
    return { assets, expenses, accumulated, payments };
  },
};

type AssetDepreciationDTO = import("@/types/fixed-assets").AssetDepreciationDTO;