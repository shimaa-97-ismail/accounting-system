import { z } from "zod";

export const createAccountSchema = z.object({
  code: z.string().min(1, "كود الحساب مطلوب"),
  name: z.string().min(2, "اسم الحساب مطلوب"),
  type: z.enum(["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"]),
  nature: z.enum(["DEBIT", "CREDIT"]),
  parentId: z.string().optional().nullable(),
  openingBalance: z.coerce.number().default(0),
  description: z.string().optional().nullable(),
});

export const updateAccountSchema = createAccountSchema.partial();