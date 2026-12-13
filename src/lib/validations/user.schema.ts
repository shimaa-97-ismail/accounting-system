import { z } from "zod";

export const createUserSchema = z.object({
  name: z.string().min(3, "الاسم يجب أن يكون 3 أحرف على الأقل"),
  email: z.string().email("بريد إلكتروني غير صالح"),
  password: z.string().min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل").optional(),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "FINANCIAL_MANAGER", "ACCOUNTANT", "AUDITOR", "PROJECT_MANAGER"]),
  jobTitle: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

export const updateUserSchema = z.object({
  name: z.string().min(3, "الاسم يجب أن يكون 3 أحرف على الأقل").optional(),
  email: z.string().email("بريد إلكتروني غير صالح").optional(),
  password: z.string().min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل").optional(),
  role: z
    .enum([
      "SUPER_ADMIN",
      "ADMIN",
      "FINANCIAL_MANAGER",
      "ACCOUNTANT",
      "AUDITOR",
      "PROJECT_MANAGER",
    ])
    .optional(),
  jobTitle: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

// export type CreateUserFormValues = z.infer<typeof createUserSchema>;