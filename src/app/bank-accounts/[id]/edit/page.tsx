import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { bankAccountService } from "@/services/bank-account.service";
import EditBankAccountClient from "./EditBankAccountClient";

type Props = { params: Promise<{ id: string }> };

export default async function EditBankAccountPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;

  let account;
  try {
    account = await bankAccountService.getById(id);
  } catch {
    notFound();
  }

  // جلب الحسابات المتاحة للربط (مع استبعاد الحساب الحالي)
  const [bankChartAccounts, cashChartAccounts] = await Promise.all([
    bankAccountService.getAvailableChartAccounts("BANK"),
    bankAccountService.getAvailableChartAccounts("CASH"),
  ]);

  return (
    <AppLayout title="تعديل الحساب">
      <div className="max-w-4xl space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-content">تعديل: {account.name}</h1>
          <p className="text-xs text-content-secondary mt-1">
            يمكنك تعديل البيانات — لكن الحساب المرتبط في شجرة الحسابات لا يمكن تغييره
          </p>
        </div>

        <EditBankAccountClient
          account={account}
          bankChartAccounts={bankChartAccounts}
          cashChartAccounts={cashChartAccounts}
        />
      </div>
    </AppLayout>
  );
}