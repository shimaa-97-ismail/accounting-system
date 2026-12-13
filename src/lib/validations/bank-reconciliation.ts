import { z } from "zod";

const periodTypes = [
  "YEAR", "H1", "H2",
  "Q1", "Q2", "Q3", "Q4",
  "M1", "M2", "M3", "M4", "M5", "M6",
  "M7", "M8", "M9", "M10", "M11", "M12",
] as const;

export const reconciliationItemSchema = z.object({
  side: z.enum(["BANK", "BOOK"]),
  type: z.enum([
    "DEPOSIT_IN_TRANSIT", "OUTSTANDING_CHECK", "BANK_ERROR",
    "BANK_CHARGE", "BANK_INTEREST", "NSF_CHECK", "BOOK_ERROR", "DIRECT_COLLECTION",
  ]),
  direction: z.enum(["ADD", "SUBTRACT"]),
  description: z.string().min(1, "الوصف مطلوب"),
  amount: z.number().positive("المبلغ يجب أن يكون أكبر من صفر"),
  reference: z.string().optional(),
  itemDate: z.string().optional(),
});

export const createReconciliationSchema = z.object({
  accountId: z.string().min(1, "اختر الحساب البنكي"),
  fiscalYear: z.coerce.number().int().min(2000).max(2100),
  periodType: z.enum(periodTypes),
  bankClosingBalance: z.number(),
  notes: z.string().optional(),
  items: z.array(reconciliationItemSchema).default([]),
});

export const updateReconciliationSchema = createReconciliationSchema.partial();

export const previewReconciliationSchema = z.object({
  accountId: z.string().min(1, "اختر الحساب البنكي"),
  fiscalYear: z.coerce.number().int().min(2000).max(2100),
  periodType: z.enum(periodTypes),
  bankClosingBalance: z.coerce.number(),
});

export type CreateReconciliationInput = z.infer<typeof createReconciliationSchema>;
export type UpdateReconciliationInput = z.infer<typeof updateReconciliationSchema>;
export type PreviewReconciliationInput = z.infer<typeof previewReconciliationSchema>;