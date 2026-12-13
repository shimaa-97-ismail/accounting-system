export type ProjectData = {
  id?: string;
  code: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  budget: number;
  status: "ACTIVE" | "ON_HOLD" | "CANCELLED" | "COMPLETED";
  category: string;
  fiscalYear: string;
  managerId: string;
  accountantId: string;
  accountChartIds: string[]; // لربط شجرة الحسابات
  attachments?: any; // لملفات JSON
};