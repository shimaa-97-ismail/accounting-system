import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { bankReconciliationService } from "@/services/bank-reconciliation.service";
import NewReconciliationClient from "./NewReconciliationClient";

export default async function NewReconciliationPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const bankAccounts = await bankReconciliationService.getBankAccounts();

  const now = new Date();
  const currentFiscalYear = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;

  return (
    <AppLayout title="تسوية بنكية جديدة">
      <div className="space-y-5 max-w-5xl">
        <div>
          <h1 className="text-2xl font-bold text-content">تسوية بنكية جديدة</h1>
          <p className="text-xs text-content-secondary mt-1">
            اختر الحساب البنكي وأدخل رصيد كشف البنك، ثم أضف عناصر التسوية
          </p>
        </div>
        <NewReconciliationClient
          bankAccounts={bankAccounts}
          defaultFiscalYear={currentFiscalYear}
        />
      </div>
    </AppLayout>
  );
}