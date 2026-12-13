"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Landmark, Wallet } from "lucide-react";
import { CURRENCY_LABELS, type Currency } from "@/types/bank-accounts";

type ChartAccount = { id: string; code: string; name: string };

type Props = {
  bankChartAccounts: ChartAccount[];
  cashChartAccounts: ChartAccount[];
};

export default function NewBankAccountClient({ bankChartAccounts, cashChartAccounts }: Props) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [accountType, setAccountType] = useState<"BANK" | "CASH">("BANK");
  const [name, setName] = useState("");
  const [bankName, setBankName] = useState("");
  const [branchName, setBranchName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [iban, setIban] = useState("");
  const [swiftCode, setSwiftCode] = useState("");
  const [currency, setCurrency] = useState<Currency>("EGP");
  const [cashierName, setCashierName] = useState("");
  const [maxCashLimit, setMaxCashLimit] = useState<number>(0);
  const [chartAccountId, setChartAccountId] = useState("");
  const [openingBalance, setOpeningBalance] = useState<number>(0);
  const [openingBalanceDate, setOpeningBalanceDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState("");

  const availableAccounts = accountType === "BANK" ? bankChartAccounts : cashChartAccounts;

  // عند تغيير النوع، أعِد ضبط الحساب المختار
  const handleTypeChange = (type: "BANK" | "CASH") => {
    setAccountType(type);
    setChartAccountId("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!chartAccountId) {
      setError("يجب اختيار حساب من شجرة الحسابات");
      return;
    }

    setIsSaving(true);

    try {
      const res = await fetch("/api/bank-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountType,
          name,
          bankName: accountType === "BANK" ? bankName || undefined : undefined,
          branchName: accountType === "BANK" ? branchName || undefined : undefined,
          accountNumber: accountType === "BANK" ? accountNumber || undefined : undefined,
          iban: accountType === "BANK" ? iban || undefined : undefined,
          swiftCode: accountType === "BANK" ? swiftCode || undefined : undefined,
          cashierName: accountType === "CASH" ? cashierName || undefined : undefined,
          maxCashLimit: accountType === "CASH" && maxCashLimit > 0 ? maxCashLimit : undefined,
          currency,
          chartAccountId,
          openingBalance,
          openingBalanceDate: openingBalance > 0 ? openingBalanceDate : undefined,
          notes: notes || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "فشل الحفظ");
      }

      router.push("/bank-accounts");
      router.refresh();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Card 1: النوع */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold text-content border-b border-border pb-2">نوع الحساب</h2>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleTypeChange("BANK")}
            className={`p-4 rounded-xl border-2 transition flex flex-col items-center gap-2 ${
              accountType === "BANK"
                ? "border-primary bg-primary-container"
                : "border-border hover:border-primary/50"
            }`}
          >
            <Landmark className="w-6 h-6 text-primary" />
            <span className="text-xs font-bold">حساب بنكي</span>
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange("CASH")}
            className={`p-4 rounded-xl border-2 transition flex flex-col items-center gap-2 ${
              accountType === "CASH"
                ? "border-primary bg-primary-container"
                : "border-border hover:border-primary/50"
            }`}
          >
            <Wallet className="w-6 h-6 text-primary" />
            <span className="text-xs font-bold">صندوق / خزينة</span>
          </button>
        </div>
      </div>

      {/* Card 2: البيانات الأساسية */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold text-content border-b border-border pb-2">البيانات الأساسية</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1.5 sm:col-span-2">
            <label className="font-bold">اسم الحساب *</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
              placeholder={accountType === "BANK" ? "البنك الأهلي - الحساب الجاري" : "الصندوق الرئيسي"}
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
            <label className="font-bold">حساب شجرة الحسابات *</label>
            <select
              value={chartAccountId}
              onChange={(e) => setChartAccountId(e.target.value)}
              required
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
            >
              <option value="">اختر الحساب</option>
              {availableAccounts.length === 0 ? (
                <option value="" disabled>
                  لا توجد حسابات متاحة — أضف حساب في شجرة الحسابات أولاً
                </option>
              ) : (
                availableAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} — {a.name}
                  </option>
                ))
              )}
            </select>
            {availableAccounts.length === 0 && (
              <p className="text-[10px] text-amber-700">
                ⚠️ اذهب إلى{" "}
                <a href="/accounts" className="underline font-bold">
                  شجرة الحسابات
                </a>{" "}
                وأضف حساب طرفي من نوع أصول (تحت 1101 أو 1102)
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Card 3: بيانات البنك (لو BANK) */}
      {accountType === "BANK" && (
        <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
          <h2 className="text-sm font-bold text-content border-b border-border pb-2">بيانات البنك</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1.5">
              <label className="font-bold">اسم البنك *</label>
              <input
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                required
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
                placeholder="البنك الأهلي المصري"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-bold">اسم الفرع</label>
              <input
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
                placeholder="فرع التجمع"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-bold">رقم الحساب</label>
              <input
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono"
                dir="ltr"
                placeholder="1234567890"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-bold">IBAN</label>
              <input
                value={iban}
                onChange={(e) => setIban(e.target.value)}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono text-[11px]"
                dir="ltr"
                placeholder="EG380019000500000000263180002"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-bold">SWIFT Code</label>
              <input
                value={swiftCode}
                onChange={(e) => setSwiftCode(e.target.value)}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono"
                dir="ltr"
                placeholder="NBEGEGCX"
              />
            </div>
          </div>
        </div>
      )}

      {/* Card 4: بيانات الصندوق (لو CASH) */}
      {accountType === "CASH" && (
        <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
          <h2 className="text-sm font-bold text-content border-b border-border pb-2">بيانات الصندوق</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1.5">
              <label className="font-bold">أمين الصندوق *</label>
              <input
                value={cashierName}
                onChange={(e) => setCashierName(e.target.value)}
                required
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
                placeholder="أحمد محمد"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-bold">حد الصرف اليومي</label>
              <input
                type="number"
                step="0.01"
                value={maxCashLimit || ""}
                onChange={(e) => setMaxCashLimit(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono text-left"
                dir="ltr"
                placeholder="5000.00"
              />
            </div>
          </div>
        </div>
      )}

      {/* Card 5: الرصيد الافتتاحي */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold text-content border-b border-border pb-2">
          الرصيد الافتتاحي (اختياري)
        </h2>
        <p className="text-[11px] text-content-muted">
          ملاحظة: الرصيد الافتتاحي في شجرة الحسابات هو الأساس. هذا الرصيد هنا للمطابقة فقط.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold">الرصيد الافتتاحي</label>
            <input
              type="number"
              step="0.01"
              value={openingBalance || ""}
              onChange={(e) => setOpeningBalance(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono text-left"
              dir="ltr"
              placeholder="0.00"
            />
          </div>
          {openingBalance > 0 && (
            <div className="space-y-1.5">
              <label className="font-bold">تاريخ الرصيد الافتتاحي</label>
              <input
                type="date"
                value={openingBalanceDate}
                onChange={(e) => setOpeningBalanceDate(e.target.value)}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
              />
            </div>
          )}
        </div>
      </div>

      {/* Card 6: ملاحظات */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold text-content border-b border-border pb-2">ملاحظات</h2>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl text-xs resize-none"
          placeholder="ملاحظات إضافية..."
        />
      </div>

      {error && <p className="text-xs text-danger font-bold text-center">{error}</p>}

      {/* Actions */}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2.5 text-sm font-semibold text-content-secondary hover:bg-surface-muted rounded-xl"
        >
          إلغاء
        </button>
        <button
          type="submit"
          disabled={isSaving || availableAccounts.length === 0}
          className="flex items-center gap-2 px-5 py-2.5 text-primary-on text-sm font-bold rounded-xl shadow disabled:opacity-50"
          style={{ backgroundColor: "var(--theme-primary)" }}
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {isSaving ? "جاري الحفظ..." : "حفظ الحساب"}
        </button>
      </div>
    </form>
  );
}