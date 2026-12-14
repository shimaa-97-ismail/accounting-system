"use server";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import { AppError } from "@/lib/error";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { updateProjectSchema } from "@/lib/validations/project.schema";
const bankAccountSchema = z.object({
  accountName: z.string().min(2),
  bankName: z.string().min(2),
  branchName: z.string().optional(),
  accountNumber: z.string().min(1),
  iban: z.string().optional(),
  currency: z.enum(["EGP", "SAR", "USD"]).default("EGP"),
  status: z.enum(["ACTIVE", "PENDING", "SUSPENDED"]).default("ACTIVE"),
  chartAccountId: z.string().optional(),
});

// export async function addProjectBankAccountAction(projectId: string, input: unknown) {
//   try {
//     await requireUser();
//     const parsed = bankAccountSchema.safeParse(input);
//     if (!parsed.success) {
//       return { ok: false as const, error: parsed.error.issues[0].message };
//     }
//   const data = parsed.data;
//     const bankAccount = await prisma.projectBankAccount.create({
//       data: { projectId, ...parsed.data, balance: 0 },
//     });

//     // ✅ لو مفيش chartAccountId، لازم ننشئ حساب في الشجرة
//     let chartAccountId = data.chartAccountId;

//     if (!chartAccountId) {
//       // 1. جلب الحساب الأب (البنوك — 1102)
//       const parentAccount = await prisma.accountChart.findFirst({
//         where: { code: "1102" },   // أو أي كود للبنوك
//         select: { id: true, level: true },
//       });

//       if (!parentAccount) {
//         return { ok: false as const, error: "حساب البنوك (1102) غير موجود في شجرة الحسابات" };
//       }
//     revalidatePath(`/projects/${projectId}`);
//     return { ok: true as const, data: bankAccount };
//   } catch (e) {
//     if (e instanceof AppError) return { ok: false as const, error: e.message };
//     console.error(e);
//     return { ok: false as const, error: "خطأ داخلي" };
//   }
// }


export async function addProjectBankAccountAction(projectId: string, input: unknown) {
  try {
    await requireUser();
    const parsed = bankAccountSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false as const, error: parsed.error.issues[0].message };
    }

    const data = parsed.data;

    // ✅ لو مفيش chartAccountId، لازم ننشئ حساب في الشجرة
    let chartAccountId = data.chartAccountId;

    if (!chartAccountId) {
      // 1. جلب الحساب الأب (البنوك — 1102)
      const parentAccount = await prisma.accountChart.findFirst({
        where: { code: "1102" },   // أو أي كود للبنوك
        select: { id: true, level: true },
      });

      if (!parentAccount) {
        return { ok: false as const, error: "حساب البنوك (1102) غير موجود في شجرة الحسابات" };
      }

      // 2. توليد كود جديد (110201، 110202...)
      const siblings = await prisma.accountChart.findMany({
        where: { parentId: parentAccount.id },
        select: { code: true },
        orderBy: { code: "desc" },
        take: 1,
      });

      let nextNumber = 1;
      if (siblings.length > 0) {
        const lastCode = siblings[0].code;
        const lastNumber = parseInt(lastCode.replace("1102", ""), 10);
        if (!isNaN(lastNumber)) nextNumber = lastNumber + 1;
      }
      const newCode = `1102${String(nextNumber).padStart(2, "0")}`;

      // 3. إنشاء الحساب
      const newAccount = await prisma.accountChart.create({
        data: {
          code: newCode,
          name: data.accountName,
          type: "ASSET",
          nature: "DEBIT",
          parentId: parentAccount.id,
          level: parentAccount.level + 1,
          isLeaf: true,
          isActive: true,
          openingBalance: 0,
        },
      });

      chartAccountId = newAccount.id;

      // 4. تحديث الأب (isLeaf = false)
      await prisma.accountChart.update({
        where: { id: parentAccount.id },
        data: { isLeaf: false },
      });
    }

    // ✅ إنشاء ProjectBankAccount مع chartAccountId
    const bankAccount = await prisma.projectBankAccount.create({
      data: {
        projectId,
        accountName: data.accountName,
        bankName: data.bankName,
        branchName: data.branchName || null,
        accountNumber: data.accountNumber,
        iban: data.iban || null,
        currency: data.currency,
        status: data.status,
        accountChartId: data.chartAccountId || null,   // ✅ إجباري
        balance: 0,
      },
    });

    revalidatePath(`/projects/${projectId}`);
    return { ok: true as const, data: bankAccount };
  } catch (e) {
    if (e instanceof AppError) return { ok: false as const, error: e.message };
    console.error(e);
    return { ok: false as const, error: "خطأ داخلي" };
  }
}
export async function updateProjectAction(projectId: string, input: unknown) {
  try {
    await requireUser();

    const parsed = updateProjectSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false as const, error: parsed.error.issues[0].message };
    }

    const data = parsed.data;

    // ✅ تحقق من تكرار الكود
    if (data.code) {
      const existing = await prisma.project.findUnique({
        where: { code: data.code },
        select: { id: true },
      });
      if (existing && existing.id !== projectId) {
        return { ok: false as const, error: "كود المشروع مستخدم بالفعل" };
      }
    }

    // ✅ تحديث المشروع
    const updateData: any = {};
    
    // البيانات الأساسية
    if (data.code !== undefined) updateData.code = data.code;
    if (data.name !== undefined) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.category !== undefined) updateData.category = data.category;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.budget !== undefined) updateData.budget = data.budget;
    if (data.fiscalYear !== undefined) updateData.fiscalYear = data.fiscalYear;
    if (data.location !== undefined) updateData.location = data.location;
    if (data.beneficiaryCount !== undefined) updateData.beneficiaryCount = data.beneficiaryCount;
    if (data.managerId !== undefined) updateData.managerId = data.managerId || null;
    if (data.accountantId !== undefined) updateData.accountantId = data.accountantId || null;
    
    // التواريخ
    if (data.startDate !== undefined) {
      updateData.startDate = data.startDate ? new Date(data.startDate) : null;
    }
    if (data.endDate !== undefined) {
      updateData.endDate = data.endDate ? new Date(data.endDate) : null;
    }

    // ✅ بنود الشجرة (many-to-many)
    if (data.accountChartIds) {
      updateData.accountCharts = {
        set: data.accountChartIds.map((id) => ({ id })),
      };
    }

    // ✅ الوثائق
    // if (data.attachments !== undefined) {
    //   updateData.attachments = data.attachments;
    // }

    const updated = await prisma.project.update({
      where: { id: projectId },
      data: updateData,
    });

    revalidatePath(`/projects/${projectId}`);
    revalidatePath(`/projects/${projectId}/edit`);
    revalidatePath("/projects");

    return { ok: true as const, data: updated };
  } catch (e) {
    if (e instanceof AppError) return { ok: false as const, error: e.message };
    console.error(e);
    return { ok: false as const, error: "خطأ داخلي" };
  }
}
