export type ReconciliationStatus = "DRAFT" | "COMPLETED";
export type ReconciliationSide = "BANK" | "BOOK";
export type ReconciliationDirection = "ADD" | "SUBTRACT";
export type ReconciliationItemType =
  | "DEPOSIT_IN_TRANSIT"
  | "OUTSTANDING_CHECK"
  | "BANK_ERROR"
  | "BANK_CHARGE"
  | "BANK_INTEREST"
  | "NSF_CHECK"
  | "BOOK_ERROR"
  | "DIRECT_COLLECTION";

export type ReconciliationItemDTO = {
  id: string;
  side: ReconciliationSide;
  type: ReconciliationItemType;
  direction: ReconciliationDirection;
  description: string;
  amount: number;
  reference?: string | null;
  itemDate?: string | null;
};

export type BankReconciliationDTO = {
  id: string;
  accountId: string;
  account: { id: string; code: string; name: string };
  fiscalYear: number;
  periodType: string;
  fromDate: string;
  toDate: string;
  bookOpeningBalance: number;
  bookClosingBalance: number;
  bankClosingBalance: number;
  adjustedBookBalance: number;
  adjustedBankBalance: number;
  status: ReconciliationStatus;
  isBalanced: boolean;
  notes?: string | null;
  createdById: string;
  createdBy?: { id: string; name: string };
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  items: ReconciliationItemDTO[];
};

export const ITEM_TYPE_LABELS: Record<ReconciliationItemType, string> = {
  DEPOSIT_IN_TRANSIT: "إيداع لم يظهر في البنك",
  OUTSTANDING_CHECK: "شيك صادر لم يُصرف",
  BANK_ERROR: "خطأ في كشف البنك",
  BANK_CHARGE: "مصاريف بنكية",
  BANK_INTEREST: "فوائد بنكية",
  NSF_CHECK: "شيك مرتجع",
  BOOK_ERROR: "خطأ في الدفاتر",
  DIRECT_COLLECTION: "تحصيل مباشر",
};

export const DEFAULT_DIRECTION: Record<ReconciliationItemType, ReconciliationDirection> = {
  DEPOSIT_IN_TRANSIT: "ADD",
  OUTSTANDING_CHECK: "SUBTRACT",
  BANK_ERROR: "SUBTRACT",
  BANK_CHARGE: "SUBTRACT",
  BANK_INTEREST: "ADD",
  NSF_CHECK: "SUBTRACT",
  BOOK_ERROR: "SUBTRACT",
  DIRECT_COLLECTION: "ADD",
};

export const DEFAULT_SIDE: Record<ReconciliationItemType, ReconciliationSide> = {
  DEPOSIT_IN_TRANSIT: "BANK",
  OUTSTANDING_CHECK: "BANK",
  BANK_ERROR: "BANK",
  BANK_CHARGE: "BOOK",
  BANK_INTEREST: "BOOK",
  NSF_CHECK: "BOOK",
  BOOK_ERROR: "BOOK",
  DIRECT_COLLECTION: "BOOK",
};