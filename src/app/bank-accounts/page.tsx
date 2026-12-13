import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Plus, Landmark, Wallet } from "lucide-react";
import { bankAccountService } from "@/services/bank-account.service";
import { ACCOUNT_TYPE_LABELS, STATUS_LABELS } from "@/types/bank-accounts";

const fmt = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2 });

export default async function BankAccountsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const accounts = await bankAccountService.list({ projectId: null, });

  const banks = accounts.filter((a) => a.accountType === "BANK");
  const cashBoxes = accounts.filter((a) => a.accountType === "CASH");

  const totalBankBalance = banks.reduce((s, a) => s + a.currentBalance, 0);
  const totalCashBalance = cashBoxes.reduce((s, a) => s + a.currentBalance, 0);

  return (
    <AppLayout title="الحسابات البنكية والخزينة">
      <div className="space-y-5">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-content">الحسابات البنكية والخزينة</h1>
            <p className="text-xs text-content-secondary mt-1">
              {accounts.length} حساب — إجمالي الرصيد: {fmt(totalBankBalance + totalCashBalance)} ج.م
            </p>
          </div>
          <Link href="/bank-accounts/new"
            className="flex items-center gap-2 px-4 py-2.5 text-primary-on text-xs font-bold rounded-xl shadow"
            style={{ backgroundColor: "var(--theme-primary)" }}>
            <Plus className="w-4 h-4" /> إضافة حساب
          </Link>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-surface-card rounded-2xl border border-border p-5">
            <p className="text-xs text-content-secondary">إجمالي الأرصدة البنكية</p>
            <p className="text-2xl font-black mt-1" dir="ltr">{fmt(totalBankBalance)}</p>
          </div>
          <div className="bg-surface-card rounded-2xl border border-border p-5">
            <p className="text-xs text-content-secondary">إجمالي النقدية</p>
            <p className="text-2xl font-black mt-1" dir="ltr">{fmt(totalCashBalance)}</p>
          </div>
          <div className="bg-surface-card rounded-2xl border border-border p-5">
            <p className="text-xs text-content-secondary">الإجمالي</p>
            <p className="text-2xl font-black mt-1" dir="ltr">{fmt(totalBankBalance + totalCashBalance)}</p>
          </div>
        </div>

        {/* Banks */}
        <div>
          <h2 className="text-sm font-bold text-content mb-3 flex items-center gap-2">
            <Landmark className="w-4 h-4 text-primary" /> الحسابات البنكية ({banks.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {banks.length === 0 ? (
              <div className="col-span-full p-8 text-center text-content-muted border border-dashed border-border rounded-xl">
                لا توجد حسابات بنكية بعد
              </div>
            ) : (
              banks.map((a) => <AccountCard key={a.id} account={a} />)
            )}
          </div>
        </div>

        {/* Cash Boxes */}
        <div>
          <h2 className="text-sm font-bold text-content mb-3 flex items-center gap-2">
            <Wallet className="w-4 h-4 text-primary" /> الصناديق ({cashBoxes.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {cashBoxes.length === 0 ? (
              <div className="col-span-full p-8 text-center text-content-muted border border-dashed border-border rounded-xl">
                لا توجد صناديق بعد
              </div>
            ) : (
              cashBoxes.map((a) => <AccountCard key={a.id} account={a} />)
            )}
          </div>
        </div>
      </div>
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 text-xs text-blue-900">
  <p className="font-bold mb-2">💡 ملاحظة:</p>
  <p>
    الحسابات البنكية <strong>الخاصة بالمشاريع</strong> مش بتظهر هنا — تظهر في صفحة كل مشروع.
  </p>
  <Link href="/projects" className="inline-flex items-center gap-1 mt-2 font-bold text-blue-700 hover:underline">
    عرض المشاريع →
  </Link>
</div>
    </AppLayout>
  );
}

function AccountCard({ account }: { account: any }) {
  return (
    <Link href={`/bank-accounts/${account.id}`}
      className="bg-surface-card rounded-2xl border border-border p-5 hover:border-primary transition space-y-3">
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center">
            {account.accountType === "BANK" ? <Landmark className="w-5 h-5" /> : <Wallet className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="text-sm font-bold">{account.name}</h3>
            {account.bankName && (
              <p className="text-xs text-content-secondary">{account.bankName}</p>
            )}
            <p className="text-[10px] text-content-muted font-mono mt-1">
              شجرة: {account.chartAccount.code} — {account.chartAccount.name}
            </p>
          </div>
        </div>

        
        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
          account.status === "ACTIVE" ? "bg-emerald-50 text-emerald-800 border-emerald-200"
            : account.status === "SUSPENDED" ? "bg-amber-50 text-amber-800 border-amber-200"
            : "bg-gray-100 text-gray-700 border-gray-200"
        }`}>
          {STATUS_LABELS[account.status as keyof typeof STATUS_LABELS]}
        </span>
      </div>

      {account.accountNumber && (
        <div className="bg-surface-muted p-3 rounded-xl text-xs space-y-1">
          <div className="flex justify-between">
            <span className="text-content-muted">رقم الحساب:</span>
            <span className="font-mono">{account.accountNumber}</span>
          </div>
          {account.iban && (
            <div className="flex justify-between">
              <span className="text-content-muted">IBAN:</span>
              <span className="font-mono text-[10px]">{account.iban}</span>
            </div>
          )}
        </div>
      )}

      <div className="pt-2 border-t border-border flex justify-between items-baseline">
        <span className="text-[11px] text-content-muted">الرصيد الحالي</span>
        <strong className={`text-base font-black ${account.currentBalance < 0 ? "text-rose-700" : "text-content"}`} dir="ltr">
          {fmt(account.currentBalance)} <span className="text-[10px] font-normal">{account.currency}</span>
        </strong>
      </div>
    </Link>
  );
}