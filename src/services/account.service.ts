import { prisma } from "@/lib/prisma";
import { AccountChartRepository } from "@/repositories/account.repository";

export class AccountService {
  static async getAllAccounts() {
    return AccountChartRepository.findAll();
  }

  static async getAccountById(id: string) {
    const account = await AccountChartRepository.findById(id);
    if (!account) throw new Error("الحساب غير موجود");
    return account;
  }

  static async createAccount(data: {
    code: string;
    name: string;
    type: any;
    nature: any;
    parentId?: string | null;
    openingBalance?: number;
    description?: string;
  }) {
    return prisma.$transaction(async (tx) => {
      // 1) منع تكرار الكود
      const existing = await tx.accountChart.findUnique({
        where: { code: data.code },
      });
      if (existing) throw new Error("كود الحساب مستخدم بالفعل");

      // 2) التحقق من الأب
      let level = 1;
      if (data.parentId) {
        const parent = await tx.accountChart.findUnique({
          where: { id: data.parentId },
          select: { level: true, type: true },
        });
        if (!parent) throw new Error("الحساب الأب غير موجود");
        if (parent.type !== data.type) {
          throw new Error("نوع الحساب يجب أن يطابق نوع الحساب الأب");
        }
        level = parent.level + 1;
      }

      // 3) الإنشاء
      const account = await tx.accountChart.create({
        data: {
          ...data,
          parentId: data.parentId ?? null,
          openingBalance: data.openingBalance ?? 0,
          level,
          isLeaf: true,
        },
      });

      // 4) تحديث الأب
      if (data.parentId) {
        await tx.accountChart.update({
          where: { id: data.parentId },
          data: { isLeaf: false },
        });
      }

      return account;
    });
  }

  static async updateAccount(id: string, data: any) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.accountChart.findUnique({
        where: { id },
        include: { children: { select: { id: true } } },
      });
      if (!current) throw new Error("الحساب غير موجود");

      if (data.code && data.code !== current.code) {
        const dup = await tx.accountChart.findUnique({
          where: { code: data.code },
        });
        if (dup) throw new Error("كود الحساب مستخدم من حساب آخر");
      }

      if (
        data.type &&
        data.type !== current.type &&
        current.children.length > 0
      ) {
        throw new Error("لا يمكن تغيير نوع حساب له أبناء");
      }

      return tx.accountChart.update({ where: { id }, data });
    });
  }

  static async deleteAccount(id: string) {
    return prisma.$transaction(async (tx) => {
      const account = await tx.accountChart.findUnique({ where: { id } });
      if (!account) throw new Error("الحساب غير موجود");

      const childrenCount = await tx.accountChart.count({
        where: { parentId: id },
      });
      if (childrenCount > 0) {
        throw new Error("لا يمكن حذف حساب يحتوي على حسابات فرعية");
      }

      // امنع الحذف لو مستخدم في قيود
      const linesCount = await tx.journalEntryLine.count({
        where: { accountId: id },
      });
      if (linesCount > 0) {
        throw new Error("لا يمكن حذف حساب مرتبط بقيود يومية");
      }

      await tx.accountChart.delete({ where: { id } });

      if (account.parentId) {
        const siblingsLeft = await tx.accountChart.count({
          where: { parentId: account.parentId },
        });
        if (siblingsLeft === 0) {
          await tx.accountChart.update({
            where: { id: account.parentId },
            data: { isLeaf: true },
          });
        }
      }

      return { success: true };
    });
  }
}