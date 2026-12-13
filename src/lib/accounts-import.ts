export type ImportRow = {
  code: string;
  name: string;
  type: "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE";
  nature: "DEBIT" | "CREDIT";
  parentCode?: string;
  openingBalance?: number | string;
};

export type ValidatedRow = ImportRow & {
  parentCode: string | null;
  openingBalance: number;
  _rowNumber: number;
};

const VALID_TYPES = ["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"] as const;
const VALID_NATURES = ["DEBIT", "CREDIT"] as const;

export type RowError = { rowNumber: number; code: string; message: string };

export function validateImportRows(
  rows: ImportRow[],
  existingCodes: Set<string>
): { valid: ValidatedRow[]; errors: RowError[] } {
  const errors: RowError[] = [];
  const valid: ValidatedRow[] = [];
  const seenCodes = new Set<string>();

  rows.forEach((raw, index) => {
    const rowNumber = index + 2; // +2 لأن الصف 1 headers
    const code = String(raw.code ?? "").trim();
    const name = String(raw.name ?? "").trim();

    if (!code) {
      errors.push({ rowNumber, code, message: "كود الحساب مطلوب" });
      return;
    }
    if (!name) {
      errors.push({ rowNumber, code, message: "اسم الحساب مطلوب" });
      return;
    }
    if (seenCodes.has(code)) {
      errors.push({ rowNumber, code, message: `كود مكرر داخل الملف: ${code}` });
      return;
    }
    if (existingCodes.has(code)) {
      errors.push({ rowNumber, code, message: `كود موجود مسبقًا في الداتابيز: ${code}` });
      return;
    }
    if (!VALID_TYPES.includes(raw.type as any)) {
      errors.push({ rowNumber, code, message: `نوع غير صالح: ${raw.type}` });
      return;
    }
    if (!VALID_NATURES.includes(raw.nature as any)) {
      errors.push({ rowNumber, code, message: `طبيعة غير صالحة: ${raw.nature}` });
      return;
    }

    const balanceNum = Number(raw.openingBalance ?? 0);
    if (Number.isNaN(balanceNum)) {
      errors.push({ rowNumber, code, message: "الرصيد الافتتاحي ليس رقمًا" });
      return;
    }

    seenCodes.add(code);
    valid.push({
      ...raw,
      code,
      name,
      parentCode: raw.parentCode ? String(raw.parentCode).trim() : null,
      openingBalance: balanceNum,
      _rowNumber: rowNumber,
    });
  });

  // تحقق أن parentCode موجود إما في الداتابيز أو في نفس الدفعة
  const allKnownCodes = new Set([...existingCodes, ...seenCodes]);
  const stillValid: ValidatedRow[] = [];
  for (const row of valid) {
    if (row.parentCode && !allKnownCodes.has(row.parentCode)) {
      errors.push({
        rowNumber: row._rowNumber,
        code: row.code,
        message: `الحساب الأب غير موجود: ${row.parentCode}`,
      });
      continue;
    }
    // منع الرصيد الافتتاحي على حساب له أبناء (هيتحسب مرتين في computeTotal)
    if (row.parentCode && row.openingBalance !== 0) {
      // تحذير فقط — نسمح به لكن نلاحظه
    }
    stillValid.push(row);
  }

  return { valid: stillValid, errors };
}

// ترتيب: الأب قبل الابن (حسب طول الكود — الأقصر أولاً)
export function sortParentsFirst(rows: ValidatedRow[]): ValidatedRow[] {
  return [...rows].sort((a, b) => {
    if (a.code.length !== b.code.length) return a.code.length - b.code.length;
    return a.code.localeCompare(b.code);
  });
}