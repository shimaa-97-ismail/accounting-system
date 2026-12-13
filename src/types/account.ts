export type SafeAccount = {
  id: string;
  code: string;
  name: string;
  type: "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE";
  nature: "DEBIT" | "CREDIT";
  parentId: string | null;
  level: number;
  isLeaf: boolean;
  openingBalance: number;
  description: string | null;
};