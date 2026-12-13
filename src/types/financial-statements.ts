export type IncomeExpenseScope =
  | { type: "organization" }
  | { type: "project"; projectId: string; projectName: string };

export type StatementAccount = {
  id: string;
  code: string;
  name: string;
  level: number;
  balance: number;
  isLeaf: boolean;
  children: StatementAccount[];
};

export type IncomeExpenseStatement = {
  meta: {
    periodLabel: string;
    from: string;      // ISO date
    to: string;        // ISO date
    scope: IncomeExpenseScope;
    generatedAt: string;
  };
  revenues: {
    groups: StatementAccount[];
    total: number;
  };
  expenses: {
    groups: StatementAccount[];
    total: number;
  };
  netSurplus: number;   // موجب = فائض، سالب = عجز
  status: "surplus" | "deficit" | "balanced";
};


export type TrialBalanceRow = {
  id: string;
  code: string;
  name: string;
  type: string;         // ASSET | LIABILITY | ...
  level: number;
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
};

export type TrialBalanceTotals = {
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
};

export type TrialBalance = {
  meta: {
    periodLabel: string;
    from: string;
    to: string;
    scope: TrialBalanceScope;
    generatedAt: string;
  };
  rows: TrialBalanceRow[];
  totals: TrialBalanceTotals;
  isBalanced: {
    opening: boolean;
    period: boolean;
    closing: boolean;
  };
};

//
export type BalanceSheetScope =
  | { type: "organization" }
  | { type: "project"; projectId: string; projectName: string };

export type BalanceSheetAccount = {
  id: string;
  code: string;
  name: string;
  level: number;
  balance: number;
  children: BalanceSheetAccount[];
};

export type BalanceSheetSection = {
  groups: BalanceSheetAccount[];
  total: number;
};

export type BalanceSheet = {
  meta: {
    asOfDate: string;          // ISO date
    asOfLabel: string;         // "كما في 31 ديسمبر 2025"
    fiscalYear: number;
    periodType: string;
    scope: BalanceSheetScope;
    generatedAt: string;
  };
  assets: BalanceSheetSection;
  liabilities: BalanceSheetSection;
  equity: {
    groups: BalanceSheetAccount[];
    currentYearNetIncome: number;   // صافي فائض/عجز السنة الحالية
    total: number;
  };
  totals: {
    assets: number;
    liabilities: number;
    equity: number;
    liabilitiesAndEquity: number;
    difference: number;             // للأمان — المفروض 0
  };
  isBalanced: boolean;
};

////
// أضف في نهاية الملف

export type CashFlowCategory = "OPERATING" | "INVESTING" | "FINANCING" | "CASH" | "NON_CASH";

export type CashFlowLine = {
  accountId: string;
  code: string;
  name: string;
  amount: number;
};

export type CashFlowSection = {
  category: "OPERATING" | "INVESTING" | "FINANCING";
  lines: CashFlowLine[];
  total: number;
};

export type CashFlowStatement = {
  meta: {
    periodLabel: string;
    from: string;
    to: string;
    scope: { type: "organization" } | { type: "project"; projectId: string; projectName: string };
    generatedAt: string;
  };
  openingCash: number;
  operating: CashFlowSection;
  investing: CashFlowSection;
  financing: CashFlowSection;
  netChange: number;
  closingCash: number;
  isConsistent: boolean;
};

export const CASH_FLOW_CATEGORY_LABELS: Record<CashFlowCategory, string> = {
  OPERATING: "تشغيلي",
  INVESTING: "استثماري",
  FINANCING: "تمويلي",
  CASH: "نقدي",
  NON_CASH: "غير نقدي",
};