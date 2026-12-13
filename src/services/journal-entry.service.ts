// services/journal-entry.service.ts
import { journalEntryRepository } from "@/repositories/journal-entry.repository";
import {
  createJournalEntrySchema,
  updateJournalEntrySchema,
  journalEntryFiltersSchema,
  cancelJournalEntrySchema,
} from "../lib/validations/journal-entry";
import {
  AppError,
  ValidationError,
  NotFoundError,
  ForbiddenError,
  ConflictError,
} from "../lib/error";
import { prisma } from "@/lib/prisma";
import { assertCanManageEntry } from "@/lib/permissions";

type EntryCtx = { userId: string; userRole: string };

function assertBalanced(
  lines: Array<{ type: "DEBIT" | "CREDIT"; amount: number }>
) {
  const debit = lines
    .filter((l) => l.type === "DEBIT")
    .reduce((s, l) => s + l.amount, 0);
  const credit = lines
    .filter((l) => l.type === "CREDIT")
    .reduce((s, l) => s + l.amount, 0);

  if (Math.abs(debit - credit) > 0.01) {
    throw new ValidationError(
      `القيد غير متوازن. الفرق: ${(debit - credit).toFixed(2)}`
    );
  }
  if (debit === 0) {
    throw new ValidationError("لا يمكن حفظ قيد بمبلغ صفر");
  }
}

async function applyLineToAccountTree(
  tx: any,
  accountId: string,
  type: "DEBIT" | "CREDIT",
  amount: number
) {
  const debitDelta = type === "DEBIT" ? amount : 0;
  const creditDelta = type === "CREDIT" ? amount : 0;

  let currentId: string | null = accountId;
  const visited = new Set<string>();

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);

    const account = await tx.accountChart.findUnique({
      where: { id: currentId },
      select: { parentId: true },
    });
    if (!account) break;

    await tx.accountChart.update({
      where: { id: currentId },
      data: {
        debitTotal: { increment: debitDelta },
        creditTotal: { increment: creditDelta },
      },
    });

    currentId = account.parentId;
  }
}

export const journalEntryService = {
  // ============ LIST ============
  async list(rawFilters: unknown) {
    const parsed = journalEntryFiltersSchema.safeParse(rawFilters);
    if (!parsed.success) {
      throw new ValidationError("فلاتر غير صالحة", parsed.error.flatten().fieldErrors);
    }
    return journalEntryRepository.findMany(parsed.data);
  },

  // ============ GET ============
  async getById(id: string) {
    const entry = await journalEntryRepository.findById(id);
    if (!entry) throw new NotFoundError("القيد غير موجود");
    return entry;
  },

  // ============ CREATE ============
async create(input: unknown, user: { userId: string; userRole: string }) {
  const parsed = createJournalEntrySchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError("بيانات غير صالحة", parsed.error.flatten().fieldErrors);
  }

  assertBalanced(parsed.data.lines);

  const userExists = await prisma.user.findUnique({
    where: { id: user.userId },
    select: { id: true },
  });
  if (!userExists) {
    throw new ValidationError("جلسة المستخدم غير صالحة.");
  }

  const MAX_RETRIES = 5;
  let lastError: any;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const year = new Date().getFullYear();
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

        const entryNumber = `${prefix}${String(nextNumber).padStart(4, "0")}`;

        console.log(`[createEntry] Attempt ${attempt}: ${entryNumber}`);

        return tx.journalEntry.create({
          data: {
            ...parsed.data,
            entryNumber,
            date: new Date(parsed.data.date),
            createdById: user.userId,
            status: "PENDING_REVIEW",
            lines: {
              create: parsed.data.lines.map((l) => ({
                accountId: l.accountId,
                type: l.type,
                amount: l.amount,
                description: l.description,
              })),
            },
          },
        });
      });
    } catch (error: any) {
      lastError = error;
      
      const isDuplicate =
        error?.code === "P2002" ||
        error?.cause?.code === "23505" ||
        error?.cause?.originalCode === "23505" ||
        error?.cause?.originalMessage?.includes("entryNumber");

      if (isDuplicate) {
        console.log(`[createEntry] Duplicate detected, retry ${attempt}/${MAX_RETRIES}`);
        await new Promise((resolve) => setTimeout(resolve, 100 * attempt));
        continue;
      }

      throw error;
    }
  }

  throw lastError;
},
//  const MAX_RETRIES = 3;
//   let lastError: any;

//   for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
//     try {
//       return await prisma.$transaction(async (tx) => {
//         const year = new Date().getFullYear();
//         const prefix = `JE/${year}/`;

//         const lastEntry = await tx.journalEntry.findFirst({
//           where: { entryNumber: { startsWith: prefix } },
//           orderBy: { entryNumber: "desc" },
//           select: { entryNumber: true },
//         });

//         let nextNumber = 1;
//         if (lastEntry) {
//           const lastNumberStr = lastEntry.entryNumber.replace(prefix, "");
//           const lastNumber = parseInt(lastNumberStr, 10);
//           if (!isNaN(lastNumber)) nextNumber = lastNumber + 1;
//         }

//         const entryNumber = `${prefix}${String(nextNumber).padStart(4, "0")}`;

//         return tx.journalEntry.create({
//           data: {
//             ...parsed.data,
//             entryNumber,
//             date: new Date(parsed.data.date),
//             createdById: user.userId,
//             status: "PENDING_REVIEW",
//             lines: {
//               create: parsed.data.lines.map((l) => ({
//                 accountId: l.accountId,
//                 type: l.type,
//                 amount: l.amount,
//                 description: l.description,
//               })),
//             },
//           },
//           include: {
//             lines: { include: { account: true } },
//             project: { select: { id: true, name: true } },
//             createdBy: { select: { id: true, name: true } },
//           },
//         });
//       });
//     } catch (error: any) {
//       lastError = error;
      
//       // ✅ لو P2002 (تكرار entryNumber) — حاول تاني
//       if (error?.code === "P2002" || error?.cause?.code === "23505") {
//         console.log(`[createEntry] Retry ${attempt}/${MAX_RETRIES} — duplicate entryNumber`);
//         // انتظر شوية قبل الـ retry
//         await new Promise((resolve) => setTimeout(resolve, 50 * attempt));
//         continue;
//       }
      
//       // خطأ تاني → ارميه
//       throw error;
//     }
//   }

//   throw lastError;
// },

  // ============ UPDATE ============
  async update(id: string, input: unknown, ctx: EntryCtx) {
    const entry = await this.getById(id);

    if (entry.status !== "PENDING_REVIEW") {
      throw new ForbiddenError("لا يمكن تعديل قيد مرحّل أو ملغى");
    }

    // ✅ فحص الصلاحية
    assertCanManageEntry({
      userId: ctx.userId,
      userRole: ctx.userRole,
      createdById: entry.createdById,
      action: "update",
    });

    const parsed = updateJournalEntrySchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("بيانات غير صالحة", parsed.error.flatten().fieldErrors);
    }

    const { lines, date, ...rest } = parsed.data;

    if (lines) {
      assertBalanced(lines);
    }

    return journalEntryRepository.update(id, {
      ...rest,
      ...(date && { date: new Date(date) }),
      ...(lines && { lines }),
    });
  },

  // ============ POST ============
  async post(id: string, ctx: EntryCtx) {
    const entry = await this.getById(id);

    if (entry.status !== "PENDING_REVIEW") {
      throw new ConflictError("القيد ليس في حالة قيد المراجعة");
    }

    // ✅ فحص الصلاحية
    assertCanManageEntry({
      userId: ctx.userId,
      userRole: ctx.userRole,
      createdById: entry.createdById,
      action: "post",
    });

    assertBalanced(
      entry.lines.map((l) => ({ type: l.type, amount: Number(l.amount) }))
    );

    return prisma.$transaction(async (tx) => {
      const posted = await tx.journalEntry.update({
        where: { id },
        data: {
          status: "POSTED",
          reviewedById: ctx.userId,
          reviewedAt: new Date(),
          postedAt: new Date(),
        },
        include: { lines: true },
      });

      // ✅ تحديث الشجرة: الحساب وكل أبائه
      for (const line of posted.lines) {
        await applyLineToAccountTree(
          tx,
          line.accountId,
          line.type,
          Number(line.amount)
        );
      }

      return posted;
    });
  },

  // ============ CANCEL ============
  async cancel(id: string, rawInput: unknown, ctx: EntryCtx) {
    const parsed = cancelJournalEntrySchema.safeParse(rawInput ?? {});
    if (!parsed.success) {
      throw new ValidationError("بيانات غير صالحة", parsed.error.flatten().fieldErrors);
    }

    const entry = await this.getById(id);

    if (entry.status === "POSTED") {
      throw new ForbiddenError("لا يمكن إلغاء قيد مرحّل — استخدم العكس");
    }
    if (entry.status === "CANCELLED") {
      throw new ConflictError("القيد ملغى بالفعل");
    }

    // ✅ فحص الصلاحية
    assertCanManageEntry({
      userId: ctx.userId,
      userRole: ctx.userRole,
      createdById: entry.createdById,
      action: "cancel",
    });

    return journalEntryRepository.updateStatus(id, "CANCELLED", {
      reviewedById: ctx.userId,
      reviewedAt: new Date(),
    });
  },

  // ============ DELETE ============
  async delete(id: string, ctx: EntryCtx) {
    const entry = await this.getById(id);

    if (entry.status !== "PENDING_REVIEW") {
      throw new ForbiddenError("لا يمكن حذف قيد مرحّل أو ملغى");
    }

    // ✅ فحص الصلاحية
    assertCanManageEntry({
      userId: ctx.userId,
      userRole: ctx.userRole,
      createdById: entry.createdById,
      action: "delete",
    });

    return journalEntryRepository.delete(id);
  },
};