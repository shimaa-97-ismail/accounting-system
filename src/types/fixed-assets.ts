export type DepreciationMethod = "STRAIGHT_LINE" | "DECLINING_BALANCE" | "UNITS_OF_PRODUCTION";
export type AssetStatus = "ACTIVE" | "FULLY_DEPRECIATED" | "DISPOSED" | "SUSPENDED";

export type FixedAssetDTO = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  category?: string | null;
  purchaseDate: string;
  purchaseCost: number;
  purchaseInvoiceNo?: string | null;
  usefulLifeMonths: number;
  salvageValue: number;
  depreciationMethod: DepreciationMethod;
  depreciationStartDate: string;
  decliningRate?: number | null;
  status: AssetStatus;
  accumulatedDepreciation: number;
  lastDepreciationDate?: string | null;
  bookValue: number;
  assetAccountId: string;
  assetAccount?: { id: string; code: string; name: string };
  depreciationExpenseAccountId: string;
  depreciationExpenseAccount?: { id: string; code: string; name: string };
  accumulatedDepreciationAccountId: string;
  accumulatedDepreciationAccount?: { id: string; code: string; name: string };
  projectId?: string | null;
  project?: { id: string; name: string } | null;
  createdById: string;
  createdBy?: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
  depreciations?: AssetDepreciationDTO[];
};

export type AssetDepreciationDTO = {
  id: string;
  fixedAssetId: string;
  periodYear: number;
  periodMonth: number;
  openingBookValue: number;
  depreciationAmount: number;
  accumulatedAfter: number;
  closingBookValue: number;
  journalEntryId?: string | null;
  notes?: string | null;
  createdAt: string;
};

export const DEPRECIATION_METHOD_LABELS: Record<DepreciationMethod, string> = {
  STRAIGHT_LINE: "القسط الثابت",
  DECLINING_BALANCE: "القسط المتناقص",
  UNITS_OF_PRODUCTION: "وحدات الإنتاج",
};

export const ASSET_STATUS_LABELS: Record<AssetStatus, string> = {
  ACTIVE: "نشط",
  FULLY_DEPRECIATED: "مُهلك بالكامل",
  DISPOSED: "مُباع",
  SUSPENDED: "موقوف",
};