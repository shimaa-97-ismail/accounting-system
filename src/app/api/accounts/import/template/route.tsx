import { NextResponse } from "next/server";

const HEADERS = [
  "code",          // كود الحساب (مطلوب)
  "name",          // اسم الحساب (مطلوب)
  "type",          // ASSET | LIABILITY | EQUITY | REVENUE | EXPENSE
  "nature",        // DEBIT | CREDIT
  "parentCode",    // كود الحساب الأب (فاضي لو root)
  "openingBalance" // الرصيد الافتتاحي (0 للحسابات الرئيسية)
];

const SAMPLE_ROWS = [
  ["1",    "الأصول",              "ASSET",     "DEBIT",  "",    "0"],
  ["11",   "الأصول المتداولة",     "ASSET",     "DEBIT",  "1",   "0"],
  ["1101", "النقدية بالصندوق",     "ASSET",     "DEBIT",  "11",  "5000.00"],
  ["1102", "البنك الأهلي",         "ASSET",     "DEBIT",  "11",  "25000.00"],
  ["2",    "الخصوم",              "LIABILITY", "CREDIT", "",    "0"],
  ["2101", "الموردون",            "LIABILITY", "CREDIT", "2",   "8000.00"],
];

export async function GET() {
  const csv = [HEADERS, ...SAMPLE_ROWS]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\r\n");

  // BOM عشان Excel يقرأ العربي صح
  const body = "\uFEFF" + csv;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="chart-of-accounts-template.csv"',
    },
  });
}