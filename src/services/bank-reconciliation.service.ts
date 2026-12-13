import { prisma } from "@/lib/prisma";
import { bankReconciliationRepository } from "@/repositories/bank-reconciliation.repository";
import {
  createReconciliationSchema,
  previewReconciliationSchema,
  type CreateReconciliationInput,
} from "@/lib/validations/bank-reconciliation";
import { getPeriodRange } from "@/lib/periods";
import { ValidationError, NotFoundError, ForbiddenError } from "@/lib/error";
import type { ReconciliationItemDTO, BankReconciliationDTO } from "@/types/bank-reconciliation";

function computeAdjusted(params: {
  bookClosingBalance: number;
  bankClosingBalance: number;
  items: Array<{ side: "BANK" | "BOOK"; direction: "ADD" | "SUBTRACT"; amount: number }>;
}) {
  let bankAdj = params.bankClosingBalance;
  let bookAdj = params.bookClosingBalance;

  for (const it of params.items) {
    const delta = it.direction === "ADD" ? it.amount : -it.amount;
    if (it.side === "BANK") bankAdj += delta;
    else bookAdj += delta;
  }

  return {
    adjustedBankBalance: bankAdj,
    adjustedBookBalance: bookAdj,
    isBalanced: Math.abs(bankAdj - bookAdj) < 0.01,
  };
}

export const bankReconciliationService = {
  /** معاينة قبل الحفظ */
  async preview(rawParams: unknown) {
    const parsed = previewReconciliationSchema.safeParse(rawParams);
    if (!parsed.success) {
      throw new ValidationError("بيانات غير صالحة", parsed.error.flatten().fieldErrors);
    }
    const params = parsed.data;

    const period = getPeriodRange({
      fiscalYear: params.fiscalYear,
      periodType: params.periodType as any,
    });


      const account = await prisma.accountChart.findUnique({
    where: { id: params.accountId },
    select: { id: true, code: true, name: true },
  });

    if (!account) throw new NotFoundError("الحساب البنكي غير موجود");

  const { bookOpeningBalance, bookClosingBalance } =
    await bankReconciliationRepository.getBookBalance(
      params.accountId,
      period.from,
      period.to
    );
    // const { bookOpeningBalance, bookClosingBalance } =
    //   await bankReconciliationRepository.getBookBalance(
    //     params.accountId,
    //     period.from,
    //     period.to
    //   );

    // const account = await bankReconciliationRepository.findById(params.accountId);
    // if (!account) throw new NotFoundError("الحساب البنكي غير موجود");

    return {
      accountId: params.accountId,
      periodLabel: period.label,
      fromDate: period.from.toISOString(),
      toDate: period.to.toISOString(),
      bookOpeningBalance,
      bookClosingBalance,
      bankClosingBalance: params.bankClosingBalance,
      difference: params.bankClosingBalance  - bookClosingBalance,
    };
  },

  /** إنشاء تسوية (مع الحفظ) */
  async create(rawInput: unknown, userId: string) {
    const parsed = createReconciliationSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError("بيانات غير صالحة", parsed.error.flatten().fieldErrors);
    }
    const params = parsed.data;

      console.log("[CREATE] rawInput.items:", (rawInput as any)?.items);
  console.log("[CREATE] parsed.items:", params.items);
    const period = getPeriodRange({
      fiscalYear: params.fiscalYear,
      periodType: params.periodType as any,
    });

    const { bookOpeningBalance, bookClosingBalance } =
      await bankReconciliationRepository.getBookBalance(
        params.accountId,
        period.from,
        period.to
      );

    const computed = computeAdjusted({
      bookClosingBalance,
      bankClosingBalance: params.bankClosingBalance,
      items: params.items,
    });

     const itemsToSave = params.items.map((it) => ({
    side: it.side,
    type: it.type,
    direction: it.direction,
    description: it.description,
    amount: it.amount,
    reference: it.reference,
    itemDate: it.itemDate ? new Date(it.itemDate) : undefined,
  }));
      console.log("[CREATE] itemsToSave:", itemsToSave);
    return bankReconciliationRepository.create({
      accountId: params.accountId,
      fiscalYear: params.fiscalYear,
      periodType: params.periodType,
      fromDate: period.from,
      toDate: period.to,
      bookOpeningBalance,
      bookClosingBalance,
      bankClosingBalance: params.bankClosingBalance,
      adjustedBookBalance: computed.adjustedBookBalance,
      adjustedBankBalance: computed.adjustedBankBalance,
      isBalanced: computed.isBalanced,
      notes: params.notes,
      createdById: userId,
      items: params.items.map((it) => ({
        side: it.side,
        type: it.type,
        direction: it.direction,
        description: it.description,
        amount: it.amount,
        reference: it.reference,
        itemDate: it.itemDate ? new Date(it.itemDate) : undefined,
      })),
    });
  },

  async list(filters?: { accountId?: string; fiscalYear?: number }) {
    return bankReconciliationRepository.findAll(filters);
  },

  async getById(id: string) {
    const rec = await bankReconciliationRepository.findById(id);
    if (!rec) throw new NotFoundError("التسوية غير موجودة");
    return rec;
  },

  async delete(id: string, userId: string) {
    const rec = await this.getById(id);
    if (rec.status === "COMPLETED") {
      throw new ForbiddenError("لا يمكن حذف تسوية مكتملة");
    }
    return bankReconciliationRepository.delete(id);
  },

  async getBankAccounts() {
    return bankReconciliationRepository.getBankAccounts();
  },
};