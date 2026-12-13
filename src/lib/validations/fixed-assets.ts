import { z } from "zod";

export const createFixedAssetSchema = z.object({
  code: z.string().min(1, "الكود مطلوب"),
  name: z.string().min(2, "الاسم مطلوب"),
  description: z.string().optional(),
  category: z.string().optional(),
  purchaseDate: z.string().refine((v) => !isNaN(Date.parse(v)), "تاريخ غير صالح"),
  purchaseCost: z.number().positive("التكلفة يجب أن تكون أكبر من صفر"),
  purchaseInvoiceNo: z.string().optional(),
  usefulLifeMonths: z.number().int().positive("العمر الإنتاجي مطلوب"),
  salvageValue: z.number().min(0).default(0),
  depreciationMethod: z.enum(["STRAIGHT_LINE", "DECLINING_BALANCE", "UNITS_OF_PRODUCTION"]),
  depreciationStartDate: z.string().refine((v) => !isNaN(Date.parse(v)), "تاريخ غير صالح"),
  decliningRate: z.number().min(0).max(100).optional(),
  assetAccountId: z.string().min(1, "حساب الأصل مطلوب"),
  depreciationExpenseAccountId: z.string().min(1, "حساب مصروف الإهلاك مطلوب"),
  accumulatedDepreciationAccountId: z.string().min(1, "حساب مجمع الإهلاك مطلوب"),
  projectId: z.string().optional(),
   paymentAccountId: z.string().optional(),   
  createPurchaseEntry: z.boolean().optional().default(true),
});

export const updateFixedAssetSchema = createFixedAssetSchema.partial();

export const runDepreciationSchema = z.object({
  fiscalYear: z.coerce.number().int().min(2000).max(2100),
  periodType: z.string(), // YEAR | M1..M12 | Q1..Q4...
  assetIds: z.array(z.string()).optional(), // لو محدد، يهلك الأصول دي فقط
  dryRun: z.coerce.boolean().optional().default(false), // معاينة بدون ترحيل
});

export type CreateFixedAssetInput = z.infer<typeof createFixedAssetSchema>;
export type UpdateFixedAssetInput = z.infer<typeof updateFixedAssetSchema>;
export type RunDepreciationInput = z.infer<typeof runDepreciationSchema>;