import { bankAccountRepository } from "@/repositories/bank-account.repository";
import {
  createBankAccountSchema,
  updateBankAccountSchema,
} from "../lib/validations/bank-accounts";
import { prisma } from "@/lib/prisma";
import { ValidationError, NotFoundError, ConflictError, ForbiddenError } from "@/lib/error";

export const bankAccountService = {
  async list(filters?: { accountType?: string; status?: string }) {
    return bankAccountRepository.findAll(filters);
  },

  async getById(id: string) {
    const account = await bankAccountRepository.findById(id);
    if (!account) throw new NotFoundError("الحساب البنكي غير موجود");
    return account;
  },

  async create(input: unknown, userId: string) {
    const parsed = createBankAccountSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("بيانات غير صالحة", parsed.error.flatten().fieldErrors);
    }
    const data = parsed.data;

    // ✅ تحقق: هل الحساب في الشجرة متاح؟
    const chartAccount = await prisma.accountChart.findUnique({
      where: { id: data.chartAccountId },
      select: { id: true, name: true, isLeaf: true, type: true },
    });
    if (!chartAccount) {
      throw new NotFoundError("الحساب في شجرة الحسابات غير موجود");
    }
    if (!chartAccount.isLeaf) {
      throw new ValidationError("يجب اختيار حساب طرفي من شجرة الحسابات");
    }
    if (chartAccount.type !== "ASSET") {
      throw new ValidationError("يجب اختيار حساب من نوع أصول");
    }

    // ✅ تحقق: هل الحساب مربوط بحساب بنكي آخر؟
    const existing = await bankAccountRepository.findByChartAccountId(data.chartAccountId);
    if (existing) {
      throw new ConflictError("هذا الحساب مربوط بحساب بنكي آخر بالفعل");
    }

    // ✅ تحقق: لو BANK، لازم bankName
    if (data.accountType === "BANK" && !data.bankName) {
      throw new ValidationError("اسم البنك مطلوب للحسابات البنكية");
    }

    // ✅ تحقق: لو CASH، لازم cashierName
    if (data.accountType === "CASH" && !data.cashierName) {
      throw new ValidationError("اسم أمين الصندوق مطلوب للصناديق");
    }

    return bankAccountRepository.create({
      ...data,
      openingBalanceDate: data.openingBalanceDate ? new Date(data.openingBalanceDate) : null,
      createdById: userId,
    });
  },

  async update(id: string, input: unknown) {
    const parsed = updateBankAccountSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("بيانات غير صالحة", parsed.error.flatten().fieldErrors);
    }

    const existing = await this.getById(id);
    if (existing.status === "CLOSED") {
      throw new ForbiddenError("لا يمكن تعديل حساب مغلق");
    }

    // لو بيغيّر chartAccountId
    if (parsed.data.chartAccountId && parsed.data.chartAccountId !== existing.chartAccountId) {
      const dup = await bankAccountRepository.findByChartAccountId(parsed.data.chartAccountId);
      if (dup && dup.id !== id) {
        throw new ConflictError("هذا الحساب مربوط بحساب بنكي آخر");
      }
    }

    const updateData: any = { ...parsed.data };
    if (parsed.data.openingBalanceDate) {
      updateData.openingBalanceDate = new Date(parsed.data.openingBalanceDate);
    }

    return bankAccountRepository.update(id, updateData);
  },

  async delete(id: string) {
    const account = await this.getById(id);

    // ✅ تحقق: هل فيه تسويات؟
    const reconciliationsCount = await prisma.bankReconciliation.count({
      where: { accountId: account.chartAccountId },
    });
    if (reconciliationsCount > 0) {
      throw new ForbiddenError("لا يمكن حذف حساب له تسويات بنكية — يمكن إيقافه بدلاً من ذلك");
    }

    return bankAccountRepository.delete(id);
  },

  async getAvailableChartAccounts(accountType: "BANK" | "CASH") {
    return bankAccountRepository.getAvailableChartAccounts(accountType);
  },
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
};