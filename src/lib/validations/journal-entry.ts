// validations/journal-entry.ts
import { z } from "zod";

export const journalEntryLineSchema = z.object({
  accountId: z.string().min(1, "اختر الحساب"),
  type: z.enum(["DEBIT", "CREDIT"]),
  amount: z.number().positive("المبلغ يجب أن يكون أكبر من صفر"),
  description: z.string().optional(),
});

export const createJournalEntrySchema = z.object({
  date: z.string().refine((val) => !isNaN(Date.parse(val)), "تاريخ غير صالح"),
  documentNumber: z.string().optional(),
  documentType: z.enum(["INVOICE", "RECEIPT", "CONTRACT", "BANK_STATEMENT", "OTHER"]).optional(),
  reference: z.string().optional(),
  description: z.string().optional(),
  projectId: z.string().optional(),
  lines: z.array(journalEntryLineSchema).min(2, "القيد يحتاج سطرين على الأقل"),
});

export const updateJournalEntrySchema = createJournalEntrySchema.partial().extend({
  lines: z.array(journalEntryLineSchema).min(2).optional(),
});

export const journalEntryFiltersSchema = z.object({
  status: z.enum(["PENDING_REVIEW", "POSTED", "CANCELLED"]).optional(),
  projectId: z.string().optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  accountId: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

export const cancelJournalEntrySchema = z.object({
  reason: z.string().optional(),
});

export type CreateJournalEntryInput = z.infer<typeof createJournalEntrySchema>;
export type UpdateJournalEntryInput = z.infer<typeof updateJournalEntrySchema>;
export type JournalEntryFilters = z.infer<typeof journalEntryFiltersSchema>;