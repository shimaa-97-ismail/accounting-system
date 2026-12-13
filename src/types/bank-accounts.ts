export type BankAccountType = "BANK" | "CASH";
export type BankAccountStatus = "ACTIVE" | "SUSPENDED" | "CLOSED";
export type Currency = "EGP" | "USD" | "EUR" | "SAR" | "AED";

export type BankAccountDTO = {
  id: string;
  accountType: BankAccountType;
  name: string;
  bankName?: string | null;
  branchName?: string | null;
  accountNumber?: string | null;
  iban?: string | null;
  swiftCode?: string | null;
  currency: Currency;
  cashierName?: string | null;
  maxCashLimit?: number | null;
  chartAccountId: string;
  chartAccount: {
    id: string;
    code: string;
    name: string;
  };
  status: BankAccountStatus;
  openingBalance: number;
  openingBalanceDate?: string | null;
  currentBalance: number;   // محسوب
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
};

export const ACCOUNT_TYPE_LABELS: Record<BankAccountType, string> = {
  BANK: "حساب بنكي",
  CASH: "صندوق/خزينة",
};

export const STATUS_LABELS: Record<BankAccountStatus, string> = {
  ACTIVE: "نشط",
  SUSPENDED: "موقوف",
  CLOSED: "مغلق",
};

export const CURRENCY_LABELS: Record<Currency, string> = {
  EGP: "جنيه مصري",
  USD: "دولار أمريكي",
  EUR: "يورو",
  SAR: "ريال سعودي",
  AED: "درهم إماراتي",
};