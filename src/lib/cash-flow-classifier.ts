import type { CashFlowCategory } from "@prisma/client";

export type ClassificationContext = {
  /** خريطة accountId → category (من الداتابيز) */
  mapping: Map<string, CashFlowCategory>;
  
  /** خريطة accountId → بيانات الحساب (للتصنيف الاحتياطي) */
  accounts: Map<string, { id: string; code: string; name: string; parentId: string | null; level: number }>;
  
  /** جذور الحسابات النقدية (IDs) — لو الـ mapping ناقص */
  cashAccountRootIds?: string[];
};

/**
 * ✅ الإصدار الجديد: يعتمد على mapping من الداتابيز
 * - لو الحساب متصنف → يرجع التصنيف
 * - لو مش متصنف → fallback بسيط (تشغيلي)
 */
export function classifyActivity(
  accountId: string,
  ctx: ClassificationContext
): CashFlowCategory {
  // 1. لو متصنف مباشرة
  const mapped = ctx.mapping.get(accountId);
  if (mapped) return mapped;

  // 2. لو مش متصنف — طلع لأعلى أب عنده تصنيف
  let currentId = ctx.accounts.get(accountId)?.parentId ?? null;
  const visited = new Set<string>();
  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const parentMapped = ctx.mapping.get(currentId);
    if (parentMapped) return parentMapped;
    currentId = ctx.accounts.get(currentId)?.parentId ?? null;
  }

  // 3. الافتراضي: تشغيلي
  return "OPERATING";
}

/**
 * هل الحساب نقدي؟
 * يعتمد على mapping من الداتابيز
 */
export function isCashAccount(
  accountId: string,
  ctx: ClassificationContext
): boolean {
  return ctx.mapping.get(accountId) === "CASH";
}

/**
 * هل الحساب غير نقدي (إهلاك)؟
 */
export function isNonCashAccount(
  accountId: string,
  ctx: ClassificationContext
): boolean {
  return ctx.mapping.get(accountId) === "NON_CASH";
}