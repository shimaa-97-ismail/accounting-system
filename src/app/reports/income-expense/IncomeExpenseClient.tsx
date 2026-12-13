"use client";

import { useState, useTransition } from "react";
import { Loader2, Printer, FileSpreadsheet } from "lucide-react";
import { getIncomeExpenseStatementAction } from "@/app/actions/financial-statements";
import type {
  IncomeExpenseStatement,
  StatementAccount,
} from "@/types/financial-statements";
import { PERIOD_LABELS, type PeriodType } from "@/lib/periods";
import { PeriodSelector } from "@/components/reports/PeriodSelector";

type Props = {
  projects: { id: string; name: string; code: string }[];
  defaultFiscalYear: number;
};

const fmt = (n: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function IncomeExpenseClient({ projects, defaultFiscalYear }: Props) {
  const [isPending, startTransition] = useTransition();
  const [statement, setStatement] = useState<IncomeExpenseStatement | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [fiscalYear, setFiscalYear] = useState(defaultFiscalYear);
  const [periodType, setPeriodType] = useState<PeriodType>("YEAR");
  const [scope, setScope] = useState<"org" | "project">("org");
  const [projectId, setProjectId] = useState("");

  const generate = () => {
    setError(null);
    startTransition(async () => {
      const result = await getIncomeExpenseStatementAction({
        fiscalYear,
        periodType,
        projectId: scope === "project" && projectId ? projectId : undefined,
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
          {/* Fiscal year */}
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

          {/* Period type */}
          {/* <div className="space-y-1.5">
            <label className="font-bold text-content-secondary">الفترة</label>
            <select
              value={periodType}
              onChange={(e) => setPeriodType(e.target.value as PeriodType)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
            >
              {(["YEAR", "H1", "H2", "Q1", "Q2", "Q3", "Q4"] as PeriodType[]).map((pt) => (
                <option key={pt} value={pt}>
                  {PERIOD_LABELS[pt]}
                </option>
              ))}
            </select>
          </div> */}

          {/* Scope */}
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

          {/* Project selector */}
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

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={generate}
            disabled={isPending || (scope === "project" && !projectId)}
            className="flex items-center gap-2 px-5 py-2.5 text-primary-on text-xs font-bold rounded-xl shadow disabled:opacity-50"
            style={{ backgroundColor: "var(--theme-primary)" }}
          >
            {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {isPending ? "جاري التوليد..." : "توليد القائمة"}
          </button>
        </div>

        {error && (
          <p className="text-xs text-danger font-bold text-center">{error}</p>
        )}
      </div>

      {/* Statement */}
      {statement && (
        <div  className="bg-white text-black rounded-2xl border border-border p-8 print:border-0 print:shadow-none print:p-0">
          {/* Header */}
          <div className="text-center border-b-2 border-gray-300 pb-4 mb-6">
            <h2 className="text-xl font-bold">قائمة الإيرادات والمصروفات</h2>
            <p className="text-sm mt-1">
              {statement.meta.scope.type === "organization"
                ? "الجمعية (كل المشاريع)"
                : `مشروع: ${statement.meta.scope.projectName}`}
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {statement.meta.periodLabel}
            </p>
          </div>

          {/* Revenues */}
          <section className="mb-6">
            <h3 className="text-sm font-bold bg-gray-100 px-3 py-2 border-y border-gray-300">
              الإيرادات
            </h3>
            <div className="mt-2">
              {statement.revenues.groups.length === 0 ? (
                <p className="text-xs text-gray-500 px-3 py-2">لا توجد إيرادات في هذه الفترة</p>
              ) : (
                statement.revenues.groups.map((g) => (
                  <AccountRows key={g.id} node={g} />
                ))
              )}
            </div>
            <div className="mt-2 flex justify-between bg-gray-50 px-3 py-2 border-y border-gray-300 font-bold text-sm">
              <span>إجمالي الإيرادات</span>
              <span dir="ltr">{fmt(statement.revenues.total)}</span>
            </div>
          </section>

          {/* Expenses */}
          <section className="mb-6">
            <h3 className="text-sm font-bold bg-gray-100 px-3 py-2 border-y border-gray-300">
              المصروفات
            </h3>
            <div className="mt-2">
              {statement.expenses.groups.length === 0 ? (
                <p className="text-xs text-gray-500 px-3 py-2">لا توجد مصروفات في هذه الفترة</p>
              ) : (
                statement.expenses.groups.map((g) => (
                  <AccountRows key={g.id} node={g} />
                ))
              )}
            </div>
            <div className="mt-2 flex justify-between bg-gray-50 px-3 py-2 border-y border-gray-300 font-bold text-sm">
              <span>إجمالي المصروفات</span>
              <span dir="ltr">{fmt(statement.expenses.total)}</span>
            </div>
          </section>

          {/* Net */}
          <div
            className={`flex justify-between px-4 py-3 border-2 font-bold text-base ${
              statement.status === "surplus"
                ? "bg-emerald-50 border-emerald-400 text-emerald-900"
                : statement.status === "deficit"
                ? "bg-rose-50 border-rose-400 text-rose-900"
                : "bg-gray-50 border-gray-400 text-gray-900"
            }`}
          >
            <span>
              {statement.status === "surplus"
                ? "الفائض"
                : statement.status === "deficit"
                ? "(العجز)"
                : "الرصيد"}
            </span>
            <span dir="ltr">{fmt(Math.abs(statement.netSurplus))} ج.م</span>
          </div>

          {/* Print button */}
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

/** عرض عودي لكل حساب وأبنائه */
function AccountRows({ node }: { node: StatementAccount }) {
  const indent = node.level * 16;
  const isParent = node.children.length > 0;

  return (
    <>
      <div
        className={`flex justify-between text-xs py-1.5 border-b border-gray-200 ${
          isParent ? "font-semibold" : ""
        }`}
        style={{ paddingRight: `${indent + 12}px` }}
      >
        <span>
          <span className="font-mono text-gray-500 text-[10px] ml-2">
            {node.code}
          </span>
          {node.name}
        </span>
        <span dir="ltr" className={isParent ? "font-bold" : ""}>
          {fmt(node.balance)}
        </span>
      </div>
      {node.children.map((c) => (
        <AccountRows key={c.id} node={c} />
      ))}
    </>
  );
}