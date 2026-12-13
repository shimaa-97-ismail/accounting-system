"use client";

import { useState, useTransition } from "react";
import { Loader2, Printer, CheckCircle2, AlertCircle } from "lucide-react";
import { getBalanceSheetAction } from "@/app/actions/financial-statements";
import type { BalanceSheet, BalanceSheetAccount } from "@/types/financial-statements";
import { PERIOD_LABELS, type PeriodType } from "@/lib/periods";
import { PeriodSelector } from "@/components/reports/PeriodSelector";
type Props = {
  projects: { id: string; name: string; code: string }[];
  defaultFiscalYear: number;
};

const fmt = (n: number) =>
  Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function BalanceSheetClient({ projects, defaultFiscalYear }: Props) {
  const [isPending, startTransition] = useTransition();
  const [statement, setStatement] = useState<BalanceSheet | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [fiscalYear, setFiscalYear] = useState(defaultFiscalYear);
  const [periodType, setPeriodType] = useState<PeriodType>("YEAR");
  const [scope, setScope] = useState<"org" | "project">("org");
  const [projectId, setProjectId] = useState("");

  const generate = () => {
    setError(null);
    startTransition(async () => {
      const result = await getBalanceSheetAction({
        fiscalYear, periodType,
        projectId: scope === "project" && projectId ? projectId : undefined,
      });
      if (!result.ok) { setError(result.error); return; }
      setStatement(result.data);
    });
  };

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="bg-surface-card border border-border rounded-2xl p-4 space-y-4 print:hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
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

          <div className="space-y-1.5">
            <label className="font-bold text-content-secondary">النطاق</label>
            <select value={scope} onChange={(e) => setScope(e.target.value as "org" | "project")}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
              <option value="org">الجمعية كلها</option>
              <option value="project">مشروع محدد</option>
            </select>
          </div>

          {scope === "project" && (
            <div className="space-y-1.5">
              <label className="font-bold text-content-secondary">المشروع</label>
              <select value={projectId} onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
                <option value="">اختر</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button type="button" onClick={generate}
            disabled={isPending || (scope === "project" && !projectId)}
            className="flex items-center gap-2 px-5 py-2.5 text-primary-on text-xs font-bold rounded-xl shadow disabled:opacity-50"
            style={{ backgroundColor: "var(--theme-primary)" }}>
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {isPending ? "جاري التوليد..." : "توليد المركز المالي"}
          </button>
        </div>

        {error && <p className="text-xs text-danger font-bold text-center">{error}</p>}
      </div>

      {/* Statement */}
      {statement && (
        <div className="bg-white text-black rounded-2xl border border-border p-8 print:border-0 print:shadow-none print:p-0">
          <div className="text-center border-b-2 border-gray-300 pb-4 mb-6">
            <h2 className="text-xl font-bold">قائمة المركز المالي</h2>
            <p className="text-sm mt-1">
              {statement.meta.scope.type === "organization"
                ? "الجمعية (كل المشاريع)"
                : `مشروع: ${statement.meta.scope.projectName}`}
            </p>
            <p className="text-xs text-gray-600 mt-1">{statement.meta.asOfLabel}</p>
          </div>

          {/* Assets */}
          <section className="mb-6">
            <h3 className="text-sm font-bold bg-gray-100 px-3 py-2 border-y border-gray-300">
              الأصول
            </h3>
            {statement.assets.groups.length === 0 ? (
              <p className="text-xs text-gray-500 px-3 py-2">لا توجد أصول</p>
            ) : (
              statement.assets.groups.map((g) => <AccountRows key={g.id} node={g} />)
            )}
            <div className="flex justify-between bg-gray-50 px-3 py-2 border-y border-gray-300 font-bold text-sm mt-2">
              <span>إجمالي الأصول</span>
              <span dir="ltr">{fmt(statement.assets.total)} ج.م</span>
            </div>
          </section>

          {/* Liabilities */}
          <section className="mb-6">
            <h3 className="text-sm font-bold bg-gray-100 px-3 py-2 border-y border-gray-300">
              الالتزامات
            </h3>
            {statement.liabilities.groups.length === 0 ? (
              <p className="text-xs text-gray-500 px-3 py-2">لا توجد التزامات</p>
            ) : (
              statement.liabilities.groups.map((g) => <AccountRows key={g.id} node={g} />)
            )}
            <div className="flex justify-between bg-gray-50 px-3 py-2 border-y border-gray-300 font-bold text-sm mt-2">
              <span>إجمالي الالتزامات</span>
              <span dir="ltr">{fmt(statement.liabilities.total)} ج.م</span>
            </div>
          </section>

          {/* Equity */}
          <section className="mb-6">
            <h3 className="text-sm font-bold bg-gray-100 px-3 py-2 border-y border-gray-300">
              حقوق الملكية (الأموال)
            </h3>
            {statement.equity.groups.length === 0 && statement.equity.currentYearNetIncome === 0 ? (
              <p className="text-xs text-gray-500 px-3 py-2">لا توجد أموال</p>
            ) : (
              <>
                {statement.equity.groups.map((g) => <AccountRows key={g.id} node={g} />)}
                {Math.abs(statement.equity.currentYearNetIncome) > 0.01 && (
                  <div className="flex justify-between text-xs py-1.5 border-b border-gray-200 px-3">
                    <span className="font-semibold">
                      {statement.equity.currentYearNetIncome >= 0
                        ? "صافي فائض السنة الحالية"
                        : "صافي عجز السنة الحالية"}
                    </span>
                    <span dir="ltr" className="font-bold">
                      {fmt(statement.equity.currentYearNetIncome)}
                    </span>
                  </div>
                )}
              </>
            )}
            <div className="flex justify-between bg-gray-50 px-3 py-2 border-y border-gray-300 font-bold text-sm mt-2">
              <span>إجمالي حقوق الملكية</span>
              <span dir="ltr">{fmt(statement.equity.total)} ج.م</span>
            </div>
          </section>

          {/* Total Liabilities + Equity */}
          <div className="flex justify-between px-4 py-3 border-2 border-gray-400 font-bold text-base bg-gray-100">
            <span>إجمالي الالتزامات + حقوق الملكية</span>
            <span dir="ltr">{fmt(statement.totals.liabilitiesAndEquity)} ج.م</span>
          </div>

          {/* Balance Check */}
          <div className={`mt-4 flex items-center justify-between p-3 rounded-xl border-2 ${
            statement.isBalanced
              ? "bg-emerald-50 border-emerald-400 text-emerald-900"
              : "bg-rose-50 border-rose-400 text-rose-900"
          }`}>
            <span className="flex items-center gap-2 text-sm font-bold">
              {statement.isBalanced ? (
                <><CheckCircle2 className="w-5 h-5" /> المعادلة متوازنة ✓</>
              ) : (
                <><AlertCircle className="w-5 h-5" /> المعادلة غير متوازنة!</>
              )}
            </span>
            {!statement.isBalanced && (
              <span dir="ltr" className="text-sm font-bold">
                الفرق: {fmt(statement.totals.difference)}
              </span>
            )}
          </div>

          <div className="mt-6 flex justify-end print:hidden">
            <button onClick={() => window.print()}
              className="flex items-center gap-1.5 px-4 py-2 bg-surface-card border border-border text-xs font-bold rounded-xl">
              <Printer className="w-3.5 h-3.5" /> طباعة
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function AccountRows({ node }: { node: BalanceSheetAccount }) {
  const indent = (node.level - 1) * 16;
  const isParent = node.children.length > 0;
  return (
    <>
      <div className={`flex justify-between text-xs py-1.5 border-b border-gray-200 ${isParent ? "font-semibold" : ""}`}
        style={{ paddingRight: `${indent + 12}px` }}>
        <span>
          <span className="font-mono text-gray-500 text-[10px] ml-2">{node.code}</span>
          {node.name}
        </span>
        <span dir="ltr" className={isParent ? "font-bold" : ""}>{fmt(node.balance)}</span>
      </div>
      {node.children.map((c) => <AccountRows key={c.id} node={c} />)}
    </>
  );
}