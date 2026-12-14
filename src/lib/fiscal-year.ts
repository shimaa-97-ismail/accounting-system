/**
 * السنة المالية المصرية: 1 يوليو → 30 يونيو
 * - لو الشهر >= يوليو (6) → السنة المالية = السنة الحالية
 * - لو الشهر < يوليو → السنة المالية = السنة السابقة
 */
export function getCurrentFiscalYear(): number {
  const now = new Date();
  return now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
}

export function getFiscalYearLabel(fiscalYear?: number): string {
  const fy = fiscalYear ?? getCurrentFiscalYear();
  return `${fy}/${fy + 1}`;
}

export function getFiscalYearRange(fiscalYear?: number): { from: Date; to: Date } {
  const fy = fiscalYear ?? getCurrentFiscalYear();
  const from = new Date(fy, 6, 1); // 1 يوليو
  const to = new Date(fy + 1, 5, 30, 23, 59, 59); // 30 يونيو
  return { from, to };
}