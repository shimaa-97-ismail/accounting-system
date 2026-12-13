"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Landmark, Wallet } from "lucide-react";
import { CURRENCY_LABELS, type Currency } from "@/types/bank-accounts";

type ChartAccount = { id: string; code: string; name: string };

type Props = {
  account: any;
  bankChartAccounts: ChartAccount[];
  cashChartAccounts: ChartAccount[];
};

export default function EditBankAccountClient({
  account,
  bankChartAccounts,
  cashChartAccounts,
}: Props) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(account.name);
  const [bankName, setBankName] = useState(account.bankName ?? "");
  const [branchName, setBranchName] = useState(account.branchName ?? "");
  const [accountNumber, setAccountNumber] = useState(account.accountNumber ?? "");
  const [iban, setIban] = useState(account.iban ?? "");
  const [swiftCode, setSwiftCode] = useState(account.swiftCode ?? "");
  const [currency, setCurrency] = useState<Currency>(account.currency);
  const [cashierName, setCashierName] = useState(account.cashierName ?? "");
  const [maxCashLimit, setMaxCashLimit] = useState<number>(account.maxCashLimit ?? 0);
  const [notes, setNotes] = useState(account.notes ?? "");

  const isBank = account.accountType === "BANK";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSaving(true);

    try {
      const res = await fetch(`/api/bank-accounts/${account.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          bankName: isBank ? bankName || undefined : undefined,
          branchName: isBank ? branchName || undefined : undefined,
          accountNumber: isBank ? accountNumber || undefined : undefined,
          iban: isBank ? iban || undefined : undefined,
          swiftCode: isBank ? swiftCode || undefined : undefined,
          cashierName: !isBank ? cashierName || undefined : undefined,
          maxCashLimit: !isBank && maxCashLimit > 0 ? maxCashLimit : undefined,
          currency,
          notes: notes || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "فشل الحفظ");

      router.push(`/bank-accounts/${account.id}`);
      router.refresh();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* بيانات أساسية */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold border-b border-border pb-2">البيانات الأساسية</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1.5 sm:col-span-2">
            <label className="font-bold">اسم الحساب *</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">العملة *</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
            >
              {Object.entries(CURRENCY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">الحساب في شجرة الحسابات</label>
            <input
              value={`${account.chartAccount.code} — ${account.chartAccount.name}`}
              disabled
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl opacity-60"
            />
            <p className="text-[10px] text-content-muted">لا يمكن تغييره بعد الإنشاء</p>
          </div>
        </div>
      </div>

      {/* بيانات البنك */}
      {isBank && (
        <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
          <h2 className="text-sm font-bold border-b border-border pb-2">بيانات البنك</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1.5">
              <label className="font-bold">اسم البنك *</label>
              <input value={bankName} onChange={(e) => setBankName(e.target.value)}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <label className="font-bold">الفرع</label>
              <input value={branchName} onChange={(e) => setBranchName(e.target.value)}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <label className="font-bold">رقم الحساب</label>
              <input value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono" dir="ltr" />
            </div>
            <div className="space-y-1.5">
              <label className="font-bold">IBAN</label>
              <input value={iban} onChange={(e) => setIban(e.target.value)}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono text-[11px]" dir="ltr" />
            </div>
            <div className="space-y-1.5">
              <label className="font-bold">SWIFT</label>
              <input value={swiftCode} onChange={(e) => setSwiftCode(e.target.value)}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono" dir="ltr" />
            </div>
          </div>
        </div>
      )}

      {/* بيانات الصندوق */}
      {!isBank && (
        <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
          <h2 className="text-sm font-bold border-b border-border pb-2">بيانات الصندوق</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1.5">
              <label className="font-bold">أمين الصندوق *</label>
              <input value={cashierName} onChange={(e) => setCashierName(e.target.value)}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <label className="font-bold">حد الصرف</label>
              <input type="number" step="0.01" value={maxCashLimit || ""}
                onChange={(e) => setMaxCashLimit(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono text-left" dir="ltr" />
            </div>
          </div>
        </div>
      )}

      {/* ملاحظات */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold border-b border-border pb-2">ملاحظات</h2>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2}
          className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl text-xs resize-none" />
      </div>

      {error && <p className="text-xs text-danger font-bold text-center">{error}</p>}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => router.back()}
          className="px-4 py-2.5 text-sm font-semibold text-content-secondary hover:bg-surface-muted rounded-xl">
          إلغاء
        </button>
        <button type="submit" disabled={isSaving}
          className="flex items-center gap-2 px-5 py-2.5 text-primary-on text-sm font-bold rounded-xl shadow disabled:opacity-50"
          style={{ backgroundColor: "var(--theme-primary)" }}>
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {isSaving ? "جاري الحفظ..." : "حفظ التعديلات"}
        </button>
      </div>
    </form>
  );
}