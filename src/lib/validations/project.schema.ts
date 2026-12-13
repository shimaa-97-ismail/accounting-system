import { z } from "zod";

export const createProjectSchema = z.object({
  code: z.string().min(2, "كود المشروع مطلوب"),
  name: z.string().min(3, "اسم المشروع مطلوب"),
  description: z.string().optional().nullable(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  budget: z.coerce.number().min(0).default(0),
  status: z.enum(["ACTIVE", "ON_HOLD", "CANCELLED", "COMPLETED"]).default("ACTIVE"),
  category: z.string().optional().nullable(),
   projectNature: z.string().optional().nullable(), // 👈 جديد
  fiscalYear: z.string().optional().nullable(),
  managerId: z.string().min(1, "مدير المشروع مطلوب"),
  accountantId: z.string().min(1, "محاسب المشروع مطلوب"),
 accountChartIds: z.array(z.string()).optional(),
   attachments: z.array(z.string()).optional(),

});


export const updateProjectSchema = z.object({
  // البيانات الأساسية
  code: z.string().min(1).optional(),
  name: z.string().min(2).optional(),
  description: z.string().optional(),
  category: z.string().optional(),
  status: z.enum(["ACTIVE", "COMPLETED", "ON_HOLD", "CANCELLED"]).optional(),
  budget: z.number().min(0).optional(),
  fiscalYear: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  location: z.string().optional(),
  beneficiaryCount: z.number().int().optional(),
  managerId: z.string().optional(),
  accountantId: z.string().optional(),
  
  // ✅ بنود الشجرة
  accountChartIds: z.array(z.string()).optional(),
  
  // ✅ الوثائق
  attachments: z.array(z.string()).optional(),
});
// export const updateProjectSchema = createProjectSchema.partial();