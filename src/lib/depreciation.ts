import type { DepreciationMethod } from "@/types/fixed-assets";

/**
 * يحسب قسط الإهلاك لشهر معين حسب الطريقة
 *
 * @returns قيمة القسط
 */
export function calculateMonthlyDepreciation(params: {
  method: DepreciationMethod;
  purchaseCost: number;
  salvageValue: number;
  usefulLifeMonths: number;
  accumulatedDepreciation: number;
  decliningRate?: number | null;
  monthsElapsed?: number;
}): number {
  const {
    method,
    purchaseCost,
    salvageValue,
    usefulLifeMonths,
    accumulatedDepreciation,
    decliningRate,
  } = params;

  const depreciableBase = purchaseCost - salvageValue;
  const currentBookValue = purchaseCost - accumulatedDepreciation;
  const remainingDepreciable = currentBookValue - salvageValue;

  // لو خلص الإهلاك
  if (remainingDepreciable <= 0) return 0;

  switch (method) {
    case "STRAIGHT_LINE": {
      // القسط الثابت = (التكلفة - الإنقاذ) / العمر الإنتاجي بالشهور
      const monthly = depreciableBase / usefulLifeMonths;
      // ✅ لا يتجاوز المتبقي
      return Math.min(monthly, remainingDepreciable);
    }

    case "DECLINING_BALANCE": {
      // القسط المتناقص: نسبة سنوية على القيمة الدفترية
      // monthly = (bookValue * annualRate) / 12
      const annualRate = (decliningRate ?? 20) / 100;
      const monthly = (currentBookValue * annualRate) / 12;
      // ✅ لا يتجاوز المتبقي
      return Math.min(monthly, remainingDepreciable);
    }

    case "UNITS_OF_PRODUCTION": {
      // غير مدعوم حالياً في الحساب التلقائي — بيحتاج إدخال وحدات الإنتاج
      // في المستقبل
      throw new Error("طريقة وحدات الإنتاج غير مدعومة للحساب التلقائي");
    }

    default:
      return 0;
  }
}

/**
 * يحسب عدد الأشهر بين تاريخين (شامل الشهر الأول)
 */
export function monthsBetween(from: Date, to: Date): number {
  return (
    (to.getFullYear() - from.getFullYear()) * 12 +
    (to.getMonth() - from.getMonth())
  );
}

/**
 * يتحقق إن الشهر تم إهلاكه أم لا
 */
export function isMonthAlreadyDepreciated(params: {
  lastDepreciationDate: Date | null;
  periodYear: number;
  periodMonth: number;
}): boolean {
  if (!params.lastDepreciationDate) return false;
  const last = params.lastDepreciationDate;
  const lastYear = last.getFullYear();
  const lastMonth = last.getMonth() + 1; // 1-12

  if (params.periodYear < lastYear) return true;
  if (params.periodYear === lastYear && params.periodMonth <= lastMonth) return true;
  return false;
}