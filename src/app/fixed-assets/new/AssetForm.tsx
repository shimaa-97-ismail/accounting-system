// src/app/fixed-assets/new/AssetForm.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { createFixedAssetAction } from "@/app/actions/fixed-assets";
import { DEPRECIATION_METHOD_LABELS, type DepreciationMethod } from "@/types/fixed-assets";

type Props = {
  assetAccounts: { id: string; code: string; name: string }[];
  expenseAccounts: { id: string; code: string; name: string }[];
  accumulatedAccounts: { id: string; code: string; name: string }[];
  paymentAccounts: { id: string; code: string; name: string }[]; 
  projects: { id: string; name: string; code: string }[];
};

export default function AssetForm({ assetAccounts, expenseAccounts, accumulatedAccounts, paymentAccounts=[], projects }: Props) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
 
console.log("paymentAccounts in AssetForm:", paymentAccounts);
  // الحقول
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split("T")[0]);
  const [purchaseCost, setPurchaseCost] = useState<number>(0);
  const [purchaseInvoiceNo, setPurchaseInvoiceNo] = useState("");
  const [usefulLifeMonths, setUsefulLifeMonths] = useState<number>(60);
  const [salvageValue, setSalvageValue] = useState<number>(0);
  const [method, setMethod] = useState<DepreciationMethod>("STRAIGHT_LINE");
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [decliningRate, setDecliningRate] = useState<number>(20);
  const [assetAccountId, setAssetAccountId] = useState(assetAccounts[0]?.id ?? "");
  const [expenseAccountId, setExpenseAccountId] = useState(expenseAccounts[0]?.id ?? "");
  const [accumulatedAccountId, setAccumulatedAccountId] = useState(accumulatedAccounts[0]?.id ?? "");
  const [projectId, setProjectId] = useState("");
const [paymentAccountId, setPaymentAccountId] = useState(paymentAccounts[0]?.id ?? "");
const [createPurchaseEntry, setCreatePurchaseEntry] = useState(true);   
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSaving(true);

   const result = await createFixedAssetAction({
    code,
    name,
    description: description || undefined,
    category: category || undefined,
    purchaseDate,
    purchaseCost,
    purchaseInvoiceNo: purchaseInvoiceNo || undefined,
    usefulLifeMonths,
    salvageValue,
    depreciationMethod: method,
    depreciationStartDate: startDate,
    decliningRate: method === "DECLINING_BALANCE" ? decliningRate : undefined,
    assetAccountId,
    depreciationExpenseAccountId: expenseAccountId,
    accumulatedDepreciationAccountId: accumulatedAccountId,
    paymentAccountId: paymentAccountId || undefined,   // ✅
    createPurchaseEntry: createPurchaseEntry && !!paymentAccountId,   // ✅
    projectId: projectId || undefined,
  });

  setIsSaving(false);
  if (!result.ok) {
    setError(result.error);
    return;
  }
  router.push("/fixed-assets");
  router.refresh();
};
  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold border-b border-border pb-2">بيانات أساسية</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold">الكود *</label>
            <input value={code} onChange={(e) => setCode(e.target.value)} required
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono"
              placeholder="AST/2026/0001" />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">الاسم *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
              placeholder="لابتوب Dell" />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">الفئة</label>
            <input value={category} onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
              placeholder="أجهزة كمبيوتر" />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">المشروع</label>
            <select value={projectId} onChange={(e) => setProjectId(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
              <option value="">بدون مشروع</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
            </select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="font-bold">الوصف</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl resize-none" />
          </div>
        </div>
      </div>

      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold border-b border-border pb-2">الشراء</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold">تاريخ الشراء *</label>
            <input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} required
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">التكلفة *</label>
            <input type="number" step="0.01" value={purchaseCost || ""}
              onChange={(e) => setPurchaseCost(parseFloat(e.target.value) || 0)} required
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono text-left"
              dir="ltr" placeholder="0.00" />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">رقم الفاتورة</label>
            <input value={purchaseInvoiceNo} onChange={(e) => setPurchaseInvoiceNo(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono" />
          </div>
          <div className="space-y-1.5">
  <label className="font-bold">حساب الدفع *</label>
  <select value={paymentAccountId} onChange={(e) => setPaymentAccountId(e.target.value)}>
    <option value="">اختر الحساب</option>
    {paymentAccounts.map((a) => (
      <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
    ))}
  </select>
  <p className="text-[10px] text-content-muted">
    الحساب اللي هيتخصم منه (بنك، صندوق، موردون)
  </p>
</div>
        </div>
      </div>

      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold border-b border-border pb-2">الإهلاك</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold">طريقة الإهلاك *</label>
            <select value={method} onChange={(e) => setMethod(e.target.value as DepreciationMethod)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
              {Object.entries(DEPRECIATION_METHOD_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">العمر الإنتاجي (شهور) *</label>
            <input type="number" value={usefulLifeMonths}
              onChange={(e) => setUsefulLifeMonths(parseInt(e.target.value) || 0)} required
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono"
              placeholder="60" />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">قيمة الإنقاذ</label>
            <input type="number" step="0.01" value={salvageValue || ""}
              onChange={(e) => setSalvageValue(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono text-left"
              dir="ltr" placeholder="0.00" />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">بداية الإهلاك *</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl" />
          </div>
          {method === "DECLINING_BALANCE" && (
            <div className="space-y-1.5">
              <label className="font-bold">نسبة الإهلاك السنوية %</label>
              <input type="number" value={decliningRate}
                onChange={(e) => setDecliningRate(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono" />
            </div>
          )}
        </div>
      </div>

      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold border-b border-border pb-2">الحسابات المحاسبية</h2>
        {/* <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold">حساب الأصل *</label>
            <select value={assetAccountId} onChange={(e) => setAssetAccountId(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
              {assetAccounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">حساب مصروف الإهلاك *</label>
            <select value={expenseAccountId} onChange={(e) => setExpenseAccountId(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
              {expenseAccounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">حساب مجمع الإهلاك *</label>
            <select value={accumulatedAccountId} onChange={(e) => setAccumulatedAccountId(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
              {accumulatedAccounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
            </select>
          </div>
        </div> */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
  <div className="space-y-1.5">
    <label className="font-bold">حساب الأصل *</label>
    <select value={assetAccountId} onChange={(e) => setAssetAccountId(e.target.value)}
      className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
      {assetAccounts.map((a) => (
        <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
      ))}
    </select>
  </div>

  <div className="space-y-1.5">
    <label className="font-bold">حساب مصروف الإهلاك *</label>
    <select value={expenseAccountId} onChange={(e) => setExpenseAccountId(e.target.value)}
      className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
      {expenseAccounts.map((a) => (
        <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
      ))}
    </select>
  </div>

  <div className="space-y-1.5">
    <label className="font-bold">حساب مجمع الإهلاك *</label>
    <select value={accumulatedAccountId} onChange={(e) => setAccumulatedAccountId(e.target.value)}
      className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
      {accumulatedAccounts.map((a) => (
        <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
      ))}
    </select>
  </div>

  {/* ✅ جديد — حساب الدفع */}
  <div className="space-y-1.5">
    <label className="font-bold">حساب الدفع *</label>
    <select
      value={paymentAccountId}
      onChange={(e) => setPaymentAccountId(e.target.value)}
      className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
    >
      <option value="">اختر الحساب</option>
      {paymentAccounts.map((a) => (
        <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
      ))}
    </select>
    <p className="text-[10px] text-content-muted">
      الحساب اللي هيتخصم منه (بنك، صندوق، موردون)
    </p>
  </div>
</div>

{/* ✅ خيار إنشاء قيد الشراء */}
<div className="mt-4 flex items-center gap-2">
  <input
    type="checkbox"
    id="createPurchaseEntry"
    checked={createPurchaseEntry}
    onChange={(e) => setCreatePurchaseEntry(e.target.checked)}
    className="w-4 h-4"
  />
  <label htmlFor="createPurchaseEntry" className="text-xs font-semibold cursor-pointer">
    إنشاء قيد الشراء تلقائياً
  </label>
</div>
<p className="text-[10px] text-content-muted mt-1">
  هيتم إنشاء قيد يومي: مدين (حساب الأصل) / دائن (حساب الدفع)
</p>
      </div>

      {error && <p className="text-xs text-danger font-bold">{error}</p>}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => router.back()}
          className="px-4 py-2.5 text-sm font-semibold text-content-secondary hover:bg-surface-muted rounded-xl">
          إلغاء
        </button>
        <button type="submit" disabled={isSaving}
          className="flex items-center gap-2 px-5 py-2.5 text-primary-on text-sm font-bold rounded-xl shadow disabled:opacity-50"
          style={{ backgroundColor: "var(--theme-primary)" }}>
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {isSaving ? "جاري الحفظ..." : "حفظ الأصل"}
        </button>
      </div>
    </form>
  );
}