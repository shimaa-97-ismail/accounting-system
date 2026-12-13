"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2, Save, CheckCircle2, AlertCircle } from "lucide-react";
import { PeriodSelector } from "@/components/reports/PeriodSelector";
import type { PeriodType } from "@/lib/periods";
import {
  createReconciliationAction,
  previewReconciliationAction,
} from "@/app/actions/bank-reconciliations";
import {
  ITEM_TYPE_LABELS, DEFAULT_DIRECTION, DEFAULT_SIDE,
  type ReconciliationItemType, type ReconciliationSide, type ReconciliationDirection,
} from "@/types/bank-reconciliation";

type Props = {
  bankAccounts: { id: string; code: string; name: string }[];
  defaultFiscalYear: number;
};

type ItemRow = {
  side: ReconciliationSide;
  type: ReconciliationItemType;
  direction: ReconciliationDirection;
  description: string;
  amount: number;
  reference: string;
};

const fmt = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function NewReconciliationClient({ bankAccounts, defaultFiscalYear }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [accountId, setAccountId] = useState(bankAccounts[0]?.id ?? "");
  const [fiscalYear, setFiscalYear] = useState(defaultFiscalYear);
  const [periodType, setPeriodType] = useState<PeriodType>("YEAR");
  const [bankClosingBalance, setBankClosingBalance] = useState<number>(0);
  const [notes, setNotes] = useState("");

  const [preview, setPreview] = useState<{
    bookOpeningBalance: number;
    bookClosingBalance: number;
    periodLabel: string;
  } | null>(null);

  const [items, setItems] = useState<ItemRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadPreview = () => {
    setError(null);
    startTransition(async () => {
      const r = await previewReconciliationAction({
        accountId, fiscalYear, periodType, bankClosingBalance,
      });
      if (!r.ok) { setError(r.error); return; }
      setPreview({
        bookOpeningBalance: r.data.bookOpeningBalance,
        bookClosingBalance: r.data.bookClosingBalance,
        periodLabel: r.data.periodLabel,
      });
    });
  };

  const addItem = () => {
    setItems([
      ...items,
      {
        side: "BANK",
        type: "DEPOSIT_IN_TRANSIT",
        direction: "ADD",
        description: "",
        amount: 0,
        reference: "",
      },
    ]);
  };

  const updateItem = (i: number, patch: Partial<ItemRow>) => {
    const next = [...items];
    next[i] = { ...next[i], ...patch };
    // تحديث الـ side والـ direction تلقائياً لو النوع اتغير
    if (patch.type) {
      next[i].side = DEFAULT_SIDE[patch.type];
      next[i].direction = DEFAULT_DIRECTION[patch.type];
    }
    setItems(next);
  };

  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));

  // الحسابات المحسوبة
  const bookClosing = preview?.bookClosingBalance ?? 0;
  const bankAdj = items
    .filter((it) => it.side === "BANK")
    .reduce((s, it) => s + (it.direction === "ADD" ? it.amount : -it.amount), bankClosingBalance);
  const bookAdj = items
    .filter((it) => it.side === "BOOK")
    .reduce((s, it) => s + (it.direction === "ADD" ? it.amount : -it.amount), bookClosing);
  const diff = bankAdj - bookAdj;
  const isBalanced = Math.abs(diff) < 0.01;

  const handleSave = () => {
    setError(null);
    const itemsToSend = items.filter((it) => it.description && it.amount > 0);

  // ✅ DEBUG
  console.log("[FORM] items to send:", itemsToSend);

  if (itemsToSend.length === 0) {
    setError("يجب إضافة عنصر واحد على الأقل");
    return;
  }

    startTransition(async () => {
      const result = await createReconciliationAction({
        accountId,
        fiscalYear,
        periodType,
        bankClosingBalance,
        notes: notes || undefined,
        items:itemsToSend,
        // items.filter((it) => it.description && it.amount > 0),
      });
      if (!result.ok) { setError(result.error); return; }
      router.push(`/bank-reconciliations/${result.data.id}`);
      router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      {/* Card 1: بيانات عامة */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold text-content border-b border-border pb-2">بيانات التسوية</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="space-y-1.5 lg:col-span-2">
            <label className="font-bold text-content-secondary">الحساب البنكي *</label>
            <select value={accountId} onChange={(e) => setAccountId(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
              {bankAccounts.length === 0 && <option value="">لا توجد حسابات بنكية</option>}
              {bankAccounts.map((a) => (
                <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-content-secondary">السنة المالية</label>
            <select value={fiscalYear} onChange={(e) => setFiscalYear(Number(e.target.value))}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
              {[defaultFiscalYear - 2, defaultFiscalYear - 1, defaultFiscalYear, defaultFiscalYear + 1].map((fy) => (
                <option key={fy} value={fy}>{fy} / {fy + 1}</option>
              ))}
            </select>
          </div>

          <PeriodSelector value={periodType} onChange={setPeriodType} />

          <div className="space-y-1.5 sm:col-span-2">
            <label className="font-bold text-content-secondary">رصيد كشف البنك (ختامي) *</label>
            <input
              type="number" step="0.01" value={bankClosingBalance || ""}
              onChange={(e) => setBankClosingBalance(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono text-left"
              dir="ltr" placeholder="0.00"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2 flex items-end">
            <button type="button" onClick={loadPreview}
              disabled={isPending || !accountId}
              className="w-full px-4 py-2 bg-surface-card border border-border text-primary text-xs font-bold rounded-xl disabled:opacity-50">
              {isPending ? "جاري الحساب..." : "احسب رصيد الدفاتر"}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-content-secondary">ملاحظات</label>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl text-xs resize-none" />
        </div>
      </div>

      {/* Card 2: الأرصدة */}
      {preview && (
        <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-3">
          <h2 className="text-sm font-bold text-content border-b border-border pb-2">
            الأرصدة — {preview.periodLabel}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Bank side */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-primary">جانب كشف البنك</h3>
              <Row label="رصيد كشف البنك" value={bankClosingBalance} bold />
              {items.filter(it => it.side === "BANK").map((it, i) => (
                <Row key={i} label={`${it.direction === "ADD" ? "+" : "−"} ${ITEM_TYPE_LABELS[it.type]}`}
                  value={it.direction === "ADD" ? it.amount : -it.amount} muted />
              ))}
              <div className="border-t border-border pt-2">
                <Row label="الرصيد المُعدّل للبنك" value={bankAdj} bold highlight />
              </div>
            </div>

            {/* Book side */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-primary">جانب الدفاتر</h3>
              <Row label="رصيد الدفاتر" value={bookClosing} bold />
              {items.filter(it => it.side === "BOOK").map((it, i) => (
                <Row key={i} label={`${it.direction === "ADD" ? "+" : "−"} ${ITEM_TYPE_LABELS[it.type]}`}
                  value={it.direction === "ADD" ? it.amount : -it.amount} muted />
              ))}
              <div className="border-t border-border pt-2">
                <Row label="الرصيد المُعدّل للدفاتر" value={bookAdj} bold highlight />
              </div>
            </div>
          </div>

          <div className={`flex items-center justify-between p-3 rounded-xl border ${
            isBalanced ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                       : "bg-rose-50 border-rose-200 text-rose-800"
          }`}>
            <span className="flex items-center gap-2 text-sm font-bold">
              {isBalanced ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              {isBalanced ? "التسوية متوازنة ✓" : `الفرق: ${fmt(diff)}`}
            </span>
          </div>
        </div>
      )}

      {/* Card 3: العناصر */}
      {preview && (
        <div className="bg-surface-card rounded-2xl border border-border overflow-hidden">
          <div className="px-5 py-3 border-b border-border flex justify-between items-center">
            <h2 className="text-sm font-bold text-content">عناصر التسوية</h2>
            <button type="button" onClick={addItem}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-primary hover:bg-surface-muted rounded-lg">
              <Plus className="w-3.5 h-3.5" /> إضافة عنصر
            </button>
          </div>

          {items.length === 0 ? (
            <p className="p-6 text-center text-xs text-content-muted">
              مفيش عناصر — لو رصيد البنك = رصيد الدفاتر، التسوية جاهزة للحفظ
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-surface-muted text-[11px]">
                  <tr>
                    <th className="px-2 py-2 text-right">الجانب*</th>
                    <th className="px-2 py-2 text-right">النوع*</th>
                    <th className="px-2 py-2 text-right">الاتجاه*</th>
                    <th className="px-2 py-2 text-right">الوصف*</th>
                    <th className="px-2 py-2 text-right">المرجع</th>
                    <th className="px-2 py-2 text-right">المبلغ*</th>
                    <th className="px-2 py-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((it, i) => (
                    <tr key={i}>
                      <td className="px-2 py-1.5">
                        <select value={it.side} onChange={(e) => updateItem(i, { side: e.target.value as any })}
                          className="w-full px-2 py-1 bg-surface-muted border border-border rounded-lg">
                          <option value="BANK">البنك</option>
                          <option value="BOOK">الدفاتر</option>
                        </select>
                      </td>
                      <td className="px-2 py-1.5">
                        <select value={it.type} onChange={(e) => updateItem(i, { type: e.target.value as any })}
                          className="w-full px-2 py-1 bg-surface-muted border border-border rounded-lg">
                          {Object.entries(ITEM_TYPE_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2 py-1.5">
                        <select value={it.direction} onChange={(e) => updateItem(i, { direction: e.target.value as any })}
                          className="w-full px-2 py-1 bg-surface-muted border border-border rounded-lg">
                          <option value="ADD">+</option>
                          <option value="SUBTRACT">−</option>
                        </select>
                      </td>
                      <td className="px-2 py-1.5">
                        <input type="text" value={it.description}
                          onChange={(e) => updateItem(i, { description: e.target.value })}
                          className="w-full px-2 py-1 bg-surface-muted border border-border rounded-lg"
                          placeholder="وصف..." />
                      </td>
                      <td className="px-2 py-1.5">
                        <input type="text" value={it.reference}
                          onChange={(e) => updateItem(i, { reference: e.target.value })}
                          className="w-full px-2 py-1 bg-surface-muted border border-border rounded-lg"
                          placeholder="رقم شيك..." />
                      </td>
                      <td className="px-2 py-1.5">
                        <input type="number" step="0.01" value={it.amount || ""}
                          onChange={(e) => updateItem(i, { amount: parseFloat(e.target.value) || 0 })}
                          className="w-full px-2 py-1 bg-surface-muted border border-border rounded-lg font-mono text-left"
                          dir="ltr" placeholder="0.00" />
                      </td>
                      <td className="px-2 py-1.5 text-center">
                        <button type="button" onClick={() => removeItem(i)}
                          className="p-1 text-danger hover:bg-rose-50 rounded-lg">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {error && <p className="text-xs text-danger font-bold text-center">{error}</p>}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => router.back()}
          className="px-4 py-2.5 text-sm font-semibold text-content-secondary hover:bg-surface-muted rounded-xl">
          إلغاء
        </button>
        <button type="button" onClick={handleSave}
          disabled={!preview || isPending}
          className="flex items-center gap-2 px-5 py-2.5 text-primary-on text-sm font-bold rounded-xl shadow disabled:opacity-50"
          style={{ backgroundColor: "var(--theme-primary)" }}>
          {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {isPending ? "جاري الحفظ..." : (isBalanced ? "حفظ (مكتملة)" : "حفظ كمسودة")}
        </button>
      </div>
    </div>
  );
}

function Row({ label, value, bold, muted, highlight }: {
  label: string; value: number; bold?: boolean; muted?: boolean; highlight?: boolean;
}) {
  return (
    <div className={`flex justify-between text-xs ${bold ? "font-bold" : ""} ${highlight ? "text-primary" : ""}`}>
      <span className={muted ? "text-content-secondary" : ""}>{label}</span>
      <span dir="ltr" className="font-mono">{fmt(value)}</span>
    </div>
  );
}