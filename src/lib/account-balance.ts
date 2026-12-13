type AccountLike = {
  nature: "DEBIT" | "CREDIT" | string;
  openingBalance?: number | string | { toString(): string } | null;
  debitTotal?: number | string | { toString(): string } | null;
  creditTotal?: number | string | { toString(): string } | null;
};

/**
 * يحسب الرصيد الصافي مع الأخذ في الاعتبار:
 * - طبيعة الحساب (مدين/دائن)
 * - الرصيد الافتتاحي
 * - إجمالي المدين والدائن من القيود المرحّلة
 */
export function computeBalance(account: AccountLike): number {
  const ob = Number(account.openingBalance ?? 0);
  const d = Number(account.debitTotal ?? 0);
  const c = Number(account.creditTotal ?? 0);

  return account.nature === "DEBIT" ? ob + d - c : ob + c - d;
}

/**
 * يحسب الرصيد بدون الرصيد الافتتاحي (تأثير القيود فقط)
 */
export function computeMovement(account: AccountLike): number {
  const d = Number(account.debitTotal ?? 0);
  const c = Number(account.creditTotal ?? 0);
  return account.nature === "DEBIT" ? d - c : c - d;
}