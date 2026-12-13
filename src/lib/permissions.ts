// src/lib/permissions.ts
import { AppError,ForbiddenError } from "./error";

/** أدوار تقدر تعدّل/تحذف/ترحّل أي قيد */
export const ROLES_THAT_CAN_MANAGE_ANY_ENTRY = [
  "SUPER_ADMIN",
  "ADMIN",
  "ORG_ADMIN",
  "FINANCIAL_MANAGER",
  "AUDITOR",
  "PROJECT_MANAGER",
] as const;

/** أدوار تقدر تعدّل/تحذف القيود اللي أنشأتها فقط */
export const ROLES_THAT_CAN_MANAGE_OWN_ENTRY = [
  "ACCOUNTANT",
] as const;

/**
 * يتحقق إن المستخدم عنده صلاحية التحكم في القيد
 * - لو من الأدوار الإدارية → يقدر على أي قيد
 * - لو محاسب → لازم يكون createdById === userId
 * - غير كده → ForbiddenError
 */
export function assertCanManageEntry(params: {
  userId: string;
  userRole: string;
  createdById: string;
  action?: "update" | "delete" | "post" | "cancel";
}) {
  const { userId, userRole, createdById, action = "update" } = params;
 // ✅ DEBUG — شوف القيم الفعلية
  console.log("[assertCanManageEntry]", {
    userRole,
    userId,
    createdById,
    action,
    isAdmin: (ROLES_THAT_CAN_MANAGE_ANY_ENTRY as readonly string[]).includes(userRole),
  });
  const actionLabel: Record<string, string> = {
    update: "تعديل",
    delete: "حذف",
    post: "ترحيل",
    cancel: "إلغاء",
  };

  // ✅ 1) الأدوار الإدارية — أي قيد
  if ((ROLES_THAT_CAN_MANAGE_ANY_ENTRY as readonly string[]).includes(userRole)) {
    return;
  }

  // ✅ 2) المحاسب — القيود اللي أنشأها فقط
  if ((ROLES_THAT_CAN_MANAGE_OWN_ENTRY as readonly string[]).includes(userRole)) {
    if (createdById === userId) return;
    throw new ForbiddenError(`لا يمكنك ${actionLabel[action]} قيد لم تنشئه`);
  }

  // ❌ 3) أي دور تاني — ممنوع
  throw new ForbiddenError(`ليس لديك صلاحية ${actionLabel[action]} القيود`);
}