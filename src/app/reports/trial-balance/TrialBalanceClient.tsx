"use client";

import { useState, useTransition } from "react";
import { Loader2, Printer, CheckCircle2, AlertCircle } from "lucide-react";
import { getTrialBalanceAction } from "@/app/actions/financial-statements";
import type { TrialBalance } from "@/types/financial-statements";
import { PeriodSelector } from "@/components/reports/PeriodSelector";

type Props = {
  projects: { id: string; name: string; code: string }[];
  defaultFiscalYear: number;
};

const fmt = (n: number) =>
  n === 0
    ? "—"
    : n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const TYPE_LABELS: Record<string, string> = {
  ASSET: "الأصول",
  LIABILITY: "الالتزامات",
  EQUITY: "الأموال وحقوق الملكية",
  REVENUE: "الإيرادات",
  EXPENSE: "المصروفات",
};

export default function TrialBalanceClient({ projects, defaultFiscalYear }: Props) {
  const [isPending, startTransition] = useTransition();
  const [statement, setStatement] = useState<TrialBalance | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [fiscalYear, setFiscalYear] = useState(defaultFiscalYear);
  const [periodType, setPeriodType] = useState<PeriodType>("YEAR");
  const [scope, setScope] = useState<"org" | "project">("org");
  const [projectId, setProjectId] = useState("");
  const [includeZero, setIncludeZero] = useState(false);

  const generate = () => {
    setError(null);
    startTransition(async () => {
      const result = await getTrialBalanceAction({
        fiscalYear,
        periodType,
        projectId: scope === "project" && projectId ? projectId : undefined,
        includeZero,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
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
            <select
              value={fiscalYear}
              onChange={(e) => setFiscalYear(Number(e.target.value))}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
            >
              {[defaultFiscalYear - 2, defaultFiscalYear - 1, defaultFiscalYear, defaultFiscalYear + 1].map((fy) => (
                <option key={fy} value={fy}>
                  {fy} / {fy + 1}
                </option>
              ))}
            </select>
          </div>

       <PeriodSelector value={periodType} onChange={setPeriodType} />

          <div className="space-y-1.5">
            <label className="font-bold text-content-secondary">النطاق</label>
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as "org" | "project")}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
            >
              <option value="org">الجمعية كلها</option>
              <option value="project">مشروع محدد</option>
            </select>
          </div>

          {scope === "project" && (
            <div className="space-y-1.5">
              <label className="font-bold text-content-secondary">المشروع</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
              >
                <option value="">اختر المشروع</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeZero}
              onChange={(e) => setIncludeZero(e.target.checked)}
              className="w-4 h-4"
            />
            <span className="text-content-secondary font-semibold">
              إظهار الحسابات ذات الرصيد الصفري
            </span>
          </label>

          <button
            type="button"
            onClick={generate}
            disabled={isPending || (scope === "project" && !projectId)}
            className="flex items-center gap-2 px-5 py-2.5 text-primary-on text-xs font-bold rounded-xl shadow disabled:opacity-50"
            style={{ backgroundColor: "var(--theme-primary)" }}
          >
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {isPending ? "جاري التوليد..." : "توليد ميزان المراجعة"}
          </button>
        </div>

        {error && <p className="text-xs text-danger font-bold text-center">{error}</p>}
      </div>

      {/* Statement */}
      {statement && (
        <div className="bg-white text-black rounded-2xl border border-border p-8 print:border-0 print:shadow-none  print:p-0">
          {/* Header */}
          <div className="text-center border-b-2 border-gray-300 pb-4 mb-6">
            <h2 className="text-xl font-bold">ميزان المراجعة</h2>
            <p className="text-sm mt-1">
              {statement.meta.scope.type === "organization"
                ? "الجمعية (كل المشاريع)"
                : `مشروع: ${statement.meta.scope.projectName}`}
            </p>
            <p className="text-xs text-gray-600 mt-1">{statement.meta.periodLabel}</p>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th rowSpan={2} className="border border-gray-300 px-2 py-2 text-center w-[8%]">الكود</th>
                  <th rowSpan={2} className="border border-gray-300 px-2 py-2 text-right w-[30%]">الحساب</th>
                  <th colSpan={2} className="border border-gray-300 px-2 py-1 text-center">رصيد افتتاحي</th>
                  <th colSpan={2} className="border border-gray-300 px-2 py-1 text-center">حركة الفترة</th>
                  <th colSpan={2} className="border border-gray-300 px-2 py-1 text-center">رصيد ختامي</th>
                </tr>
                <tr className="bg-gray-50">
                  <th className="border border-gray-300 px-2 py-1 text-center text-[10px]">مدين</th>
                  <th className="border border-gray-300 px-2 py-1 text-center text-[10px]">دائن</th>
                  <th className="border border-gray-300 px-2 py-1 text-center text-[10px]">مدين</th>
                  <th className="border border-gray-300 px-2 py-1 text-center text-[10px]">دائن</th>
                  <th className="border border-gray-300 px-2 py-1 text-center text-[10px]">مدين</th>
                  <th className="border border-gray-300 px-2 py-1 text-center text-[10px]">دائن</th>
                </tr>
              </thead>
              <tbody>
                {statement.rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="border border-gray-300 px-2 py-6 text-center text-gray-500">
                      لا توجد حركات في هذه الفترة
                    </td>
                  </tr>
                ) : (
                  statement.rows.map((r) => (
                    <tr key={r.id} className="hover:bg-gray-50">
                      <td className="border border-gray-300 px-2 py-1 text-center font-mono text-[10px]">
                        {r.code}
                      </td>
                      <td className="border border-gray-300 px-2 py-1">
                        <span style={{ paddingRight: `${Math.max(0, r.level - 1) * 8}px` }}>
                          {r.name}
                        </span>
                      </td>
                      <td className="border border-gray-300 px-2 py-1 text-left font-mono" dir="ltr">
                        {fmt(r.openingDebit)}
                      </td>
                      <td className="border border-gray-300 px-2 py-1 text-left font-mono" dir="ltr">
                        {fmt(r.openingCredit)}
                      </td>
                      <td className="border border-gray-300 px-2 py-1 text-left font-mono" dir="ltr">
                        {fmt(r.periodDebit)}
                      </td>
                      <td className="border border-gray-300 px-2 py-1 text-left font-mono" dir="ltr">
                        {fmt(r.periodCredit)}
                      </td>
                      <td className="border border-gray-300 px-2 py-1 text-left font-mono font-bold" dir="ltr">
                        {fmt(r.closingDebit)}
                      </td>
                      <td className="border border-gray-300 px-2 py-1 text-left font-mono font-bold" dir="ltr">
                        {fmt(r.closingCredit)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="bg-gray-200 font-bold">
                  <td colSpan={2} className="border border-gray-300 px-2 py-2 text-center">
                    الإجماليات
                  </td>
                  <td className="border border-gray-300 px-2 py-2 text-left font-mono" dir="ltr">
                    {fmt(statement.totals.openingDebit)}
                  </td>
                  <td className="border border-gray-300 px-2 py-2 text-left font-mono" dir="ltr">
                    {fmt(statement.totals.openingCredit)}
                  </td>
                  <td className="border border-gray-300 px-2 py-2 text-left font-mono" dir="ltr">
                    {fmt(statement.totals.periodDebit)}
                  </td>
                  <td className="border border-gray-300 px-2 py-2 text-left font-mono" dir="ltr">
                    {fmt(statement.totals.periodCredit)}
                  </td>
                  <td className="border border-gray-300 px-2 py-2 text-left font-mono" dir="ltr">
                    {fmt(statement.totals.closingDebit)}
                  </td>
                  <td className="border border-gray-300 px-2 py-2 text-left font-mono" dir="ltr">
                    {fmt(statement.totals.closingCredit)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Balance Check */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <BalanceBadge label="الافتتاحي" balanced={statement.isBalanced.opening} />
            <BalanceBadge label="حركة الفترة" balanced={statement.isBalanced.period} />
            <BalanceBadge label="الختامي" balanced={statement.isBalanced.closing} />
          </div>

          {/* Print */}
          <div className="mt-6 flex justify-end gap-2 print:hidden">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-4 py-2 bg-surface-card border border-border text-xs font-bold rounded-xl"
            >
              <Printer className="w-3.5 h-3.5" /> طباعة
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function BalanceBadge({ label, balanced }: { label: string; balanced: boolean }) {
  return (
    <div
      className={`flex items-center justify-between p-3 rounded-xl border text-xs font-bold ${
        balanced
          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
          : "bg-rose-50 border-rose-200 text-rose-800"
      }`}
    >
      <span>{label}</span>
      <span className="flex items-center gap-1">
        {balanced ? (
          <>
            <CheckCircle2 className="w-3.5 h-3.5" /> متوازن
          </>
        ) : (
          <>
            <AlertCircle className="w-3.5 h-3.5" /> غير متوازن
          </>
        )}
      </span>
    </div>
  );
}