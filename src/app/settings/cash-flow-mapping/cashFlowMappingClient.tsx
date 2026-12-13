"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2 } from "lucide-react";
import { CASH_FLOW_CATEGORY_LABELS, type CashFlowCategory } from "@/types/financial-statements";

type Account = {
  id: string;
  code: string;
  name: string;
  level: number;
  parentId: string | null;
  isLeaf: boolean;
};

type Mapping = {
  id: string;
  accountId: string;
  category: string;
};

const CATEGORY_COLORS: Record<CashFlowCategory, string> = {
  OPERATING: "bg-blue-50 text-blue-800 border-blue-200",
  INVESTING: "bg-purple-50 text-purple-800 border-purple-200",
  FINANCING: "bg-emerald-50 text-emerald-800 border-emerald-200",
  CASH: "bg-amber-50 text-amber-800 border-amber-200",
  NON_CASH: "bg-gray-100 text-gray-700 border-gray-200",
};

export default function CashFlowMappingClient({
  accounts,
  mappings: initialMappings,
}: {
  accounts: Account[];
  mappings: Mapping[];
}) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);

  const [changes, setChanges] = useState<Record<string, CashFlowCategory>>(() => {
    const m: Record<string, CashFlowCategory> = {};
    for (const map of initialMappings) {
      m[map.accountId] = map.category as CashFlowCategory;
    }
    return m;
  });

  const handleChange = (accountId: string, category: CashFlowCategory | "") => {
    setChanges((prev) => {
      const next = { ...prev };
      if (category) next[accountId] = category;
      else delete next[accountId];
      return next;
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/cash-flow-mapping/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mappings: changes }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "فشل الحفظ");
      router.refresh();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-blue-900">
        <p className="font-bold mb-1">💡 دليل التصنيف السريع:</p>
        <ul className="space-y-1 list-disc pr-5">
          <li><strong>نقدي:</strong> الصناديق والبنوك (يُستخدم لحساب الرصيد النقدي)</li>
          <li><strong>تشغيلي:</strong> الإيرادات والمصروفات والمدينون والدائنون (الافتراضي)</li>
          <li><strong>استثماري:</strong> شراء وبيع الأصول الثابتة</li>
          <li><strong>تمويلي:</strong> رأس المال والأموال المقيدة والقروض</li>
          <li><strong>غير نقدي:</strong> الإهلاك (يُستثنى من القائمة)</li>
        </ul>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-2 px-5 py-2.5 text-primary-on text-xs font-bold rounded-xl shadow disabled:opacity-50"
          style={{ backgroundColor: "var(--theme-primary)" }}
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {isSaving ? "جاري الحفظ..." : "حفظ التصنيفات"}
        </button>
      </div>

      <div className="bg-surface-card border border-border rounded-2xl overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-surface-muted">
            <tr>
              <th className="px-4 py-3 text-right">الكود</th>
              <th className="px-4 py-3 text-right">الاسم</th>
              <th className="px-4 py-3 text-right">الحالة</th>
              <th className="px-4 py-3 text-right">التصنيف</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {accounts.map((acc) => {
              const current = changes[acc.id];
              return (
                <tr key={acc.id} className="hover:bg-surface-muted/40">
                  <td className="px-4 py-2 font-mono">{acc.code}</td>
                  <td className="px-4 py-2" style={{ paddingRight: `${acc.level * 16}px` }}>
                    {acc.name}
                    {!acc.isLeaf && <span className="text-[10px] text-content-muted mr-2">(رئيسي)</span>}
                  </td>
                  <td className="px-4 py-2">
                    {current ? (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${CATEGORY_COLORS[current]}`}>
                        {CASH_FLOW_CATEGORY_LABELS[current]}
                      </span>
                    ) : (
                      <span className="text-content-muted">—</span>
                    )}
                  </td>
                  <td className="px-4 py-2">
                    <select
                      value={current ?? ""}
                      onChange={(e) => handleChange(acc.id, e.target.value as CashFlowCategory | "")}
                      className="w-full px-2 py-1 bg-surface-muted border border-border rounded-lg"
                    >
                      <option value="">— بدون تصنيف —</option>
                      {(Object.keys(CASH_FLOW_CATEGORY_LABELS) as CashFlowCategory[]).map((c) => (
                        <option key={c} value={c}>{CASH_FLOW_CATEGORY_LABELS[c]}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}