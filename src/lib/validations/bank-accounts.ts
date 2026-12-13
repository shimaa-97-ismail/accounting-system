import { z } from "zod";

export const createBankAccountSchema = z.object({
  accountType: z.enum(["BANK", "CASH"]),
  name: z.string().min(2, "الاسم مطلوب"),
  
  // للبنوك
  bankName: z.string().optional(),
  branchName: z.string().optional(),
  accountNumber: z.string().optional(),
  iban: z.string().optional(),
  swiftCode: z.string().optional(),
  
  // للصناديق
  cashierName: z.string().optional(),
  maxCashLimit: z.number().positive().optional(),
  
  currency: z.enum(["EGP", "USD", "EUR", "SAR", "AED"]).default("EGP"),
  
  // الربط
  chartAccountId: z.string().min(1, "يجب اختيار حساب من شجرة الحسابات"),
  
  // رصيد افتتاحي
  openingBalance: z.number().default(0),
  openingBalanceDate: z.string().optional(),
  
  notes: z.string().optional(),
});

export const updateBankAccountSchema = createBankAccountSchema.partial();

export type CreateBankAccountInput = z.infer<typeof createBankAccountSchema>;