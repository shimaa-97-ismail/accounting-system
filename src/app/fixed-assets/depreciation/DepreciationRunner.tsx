// src/app/fixed-assets/depreciation/DepreciationRunner.tsx
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Play, Eye, CheckCircle2 } from "lucide-react";
import { runDepreciationAction } from "@/app/actions/fixed-assets";
import { PeriodSelector } from "@/components/reports/PeriodSelector";
import type { PeriodType } from "@/lib/periods";

const fmt = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2 });

type Result = {
  dryRun: boolean;
  periodLabel: string;
  results: Array<{
    assetCode: string;
    assetName: string;
    periodYear: number;
    periodMonth: number;
    openingBookValue: number;
    depreciationAmount: number;
    closingBookValue: number;
  }>;
  totalDepreciation: number;
  createdCount?: number;
};

export default function DepreciationRunner({ defaultFiscalYear }: { defaultFiscalYear: number }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [fiscalYear, setFiscalYear] = useState(defaultFiscalYear);
  const [periodType, setPeriodType] = useState<PeriodType>("M1");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = (dryRun: boolean) => {
    setError(null);
    setResult(null);
    startTransition(async () => {
      const r = await runDepreciationAction({ fiscalYear, periodType, dryRun });
      if (!r.ok) { setError(r.error); return; }
      setResult(r.data as Result);
      if (!dryRun) router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold">السنة المالية</label>
            <select value={fiscalYear} onChange={(e) => setFiscalYear(Number(e.target.value))}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
              {[defaultFiscalYear - 2, defaultFiscalYear - 1, defaultFiscalYear, defaultFiscalYear + 1].map((fy) => (
                <option key={fy} value={fy}>{fy} / {fy + 1}</option>
              ))}
            </select>
          </div>
          <PeriodSelector value={periodType} onChange={setPeriodType} />
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => run(true)} disabled={isPending}
            className="flex items-center gap-2 px-4 py-2.5 bg-surface-card border border-border text-primary text-xs font-bold rounded-xl disabled:opacity-50">
            {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />}
            معاينة
          </button>
          <button type="button" onClick={() => run(false)} disabled={isPending}
            className="flex items-center gap-2 px-5 py-2.5 text-primary-on text-xs font-bold rounded-xl shadow disabled:opacity-50"
            style={{ backgroundColor: "var(--theme-primary)" }}>
            {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            تشغيل الإهلاك
          </button>
        </div>

        {error && <p className="text-xs text-danger font-bold text-center">{error}</p>}
      </div>

      {result && (
        <div className="bg-surface-card rounded-2xl border border-border overflow-hidden">
          <div className="px-5 py-3 border-b border-border flex justify-between items-center">
            <div>
              <h2 className="text-sm font-bold">
                {result.dryRun ? "🔍 معاينة" : "✅ تم التشغيل"} — {result.periodLabel}
              </h2>
              <p className="text-xs text-content-secondary">
                إجمالي الإهلاك: {fmt(result.totalDepreciation)} ج.م
                {!result.dryRun && ` — ${result.createdCount} قيد`}
              </p>
            </div>
            {!result.dryRun && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
          </div>

          {result.results.length === 0 ? (
            <p className="p-8 text-center text-xs text-content-muted">
              لا توجد أصول تحتاج إهلاك في هذه الفترة
            </p>
          ) : (
            <table className="w-full text-xs">
              <thead className="bg-surface-muted text-[11px]">
                <tr>
                  <th className="px-3 py-2 text-right">الكود</th>
                  <th className="px-3 py-2 text-right">الأصل</th>
                  <th className="px-3 py-2 text-right">الشهر</th>
                  <th className="px-3 py-2 text-left">قيمة بداية</th>
                  <th className="px-3 py-2 text-left">قسط</th>
                  <th className="px-3 py-2 text-left">قيمة نهاية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {result.results.map((r, i) => (
                  <tr key={i} className="hover:bg-surface-muted/30">
                    <td className="px-3 py-2 font-mono">{r.assetCode}</td>
                    <td className="px-3 py-2">{r.assetName}</td>
                    <td className="px-3 py-2">{r.periodMonth}/{r.periodYear}</td>
                    <td className="px-3 py-2 font-mono text-left" dir="ltr">{fmt(r.openingBookValue)}</td>
                    <td className="px-3 py-2 font-mono text-left font-bold text-rose-700" dir="ltr">{fmt(r.depreciationAmount)}</td>
                    <td className="px-3 py-2 font-mono text-left text-emerald-700" dir="ltr">{fmt(r.closingBookValue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}