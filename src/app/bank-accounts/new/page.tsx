import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { bankAccountService } from "@/services/bank-account.service";
import NewBankAccountClient from "./NewBankAccountClient";

export default async function NewBankAccountPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  // جلب الحسابات المتاحة للربط (بنوك + صناديق)
  const [bankChartAccounts, cashChartAccounts] = await Promise.all([
    bankAccountService.getAvailableChartAccounts("BANK"),
    bankAccountService.getAvailableChartAccounts("CASH"),
  ]);

  return (
    <AppLayout title="إضافة حساب بنكي أو صندوق">
      <div className="max-w-4xl space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-content">إضافة حساب بنكي أو صندوق</h1>
          <p className="text-xs text-content-secondary mt-1">
            ربط حساب من شجرة الحسابات بحساب بنكي أو صندوق
          </p>
        </div>

        <NewBankAccountClient
          bankChartAccounts={bankChartAccounts}
          cashChartAccounts={cashChartAccounts}
        />
      </div>
    </AppLayout>
  );
}