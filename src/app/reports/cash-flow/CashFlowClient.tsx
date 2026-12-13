"use client";

import { useState, useTransition } from "react";
import { Loader2, Printer, CheckCircle2, AlertCircle } from "lucide-react";
import { getCashFlowStatementAction } from "@/app/actions/cash-flow";
import { PeriodSelector } from "@/components/reports/PeriodSelector";
import type { PeriodType } from "@/lib/periods";
import type { CashFlowStatement, CashFlowSection } from "@/types/financial-statements";

type Props = {
  projects: { id: string; name: string; code: string }[];
  defaultFiscalYear: number;
};

const fmt = (n: number) =>
  Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ACTIVITY_LABELS = {
  OPERATING: "الأنشطة التشغيلية",
  INVESTING: "الأنشطة الاستثمارية",
  FINANCING: "الأنشطة التمويلية",
};

function SignedAmount({ value, bold }: { value: number; bold?: boolean }) {
  return (
    <span
      dir="ltr"
      className={`font-mono ${bold ? "font-bold" : ""} ${
        value >= 0 ? "text-emerald-700" : "text-rose-700"
      }`}
    >
      {value >= 0 ? "" : "−"}
      {fmt(value)}
    </span>
  );
}

export default function CashFlowClient({ projects, defaultFiscalYear }: Props) {
  const [isPending, startTransition] = useTransition();
  const [statement, setStatement] = useState<CashFlowStatement | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [fiscalYear, setFiscalYear] = useState(defaultFiscalYear);
  const [periodType, setPeriodType] = useState<PeriodType>("YEAR");
  const [scope, setScope] = useState<"org" | "project">("org");
  const [projectId, setProjectId] = useState("");

  const generate = () => {
    setError(null);
    startTransition(async () => {
      const result = await getCashFlowStatementAction({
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
          <div className="space-y-1.5">
            <label className="font-bold text-content-secondary">السنة المالية</label>
            <select
              value={fiscalYear}
              onChange={(e) => setFiscalYear(Number(e.target.value))}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
            >
              {[defaultFiscalYear - 2, defaultFiscalYear - 1, defaultFiscalYear, defaultFiscalYear + 1].map((fy) => (
                <option key={fy} value={fy}>{fy} / {fy + 1}</option>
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
                  <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={generate}
            disabled={isPending || (scope === "project" && !projectId)}
            className="flex items-center gap-2 px-5 py-2.5 text-primary-on text-xs font-bold rounded-xl shadow disabled:opacity-50"
            style={{ backgroundColor: "var(--theme-primary)" }}
          >
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {isPending ? "جاري التوليد..." : "توليد القائمة"}
          </button>
        </div>

        {error && <p className="text-xs text-danger font-bold text-center">{error}</p>}
      </div>

      {/* Statement */}
      {statement && (
        <div className="bg-white text-black rounded-2xl border border-border p-8 print:border-0 print:shadow-none print:p-0">
          <div className="text-center border-b-2 border-gray-300 pb-4 mb-6">
            <h2 className="text-xl font-bold">قائمة التدفقات النقدية</h2>
            <p className="text-sm mt-1">
              {statement.meta.scope.type === "organization"
                ? "الجمعية (كل المشاريع)"
                : `مشروع: ${statement.meta.scope.projectName}`}
            </p>
            <p className="text-xs text-gray-600 mt-1">{statement.meta.periodLabel}</p>
          </div>

          {/* Opening */}
          <div className="flex justify-between px-3 py-2 border-y border-gray-300 bg-gray-100 font-bold text-sm">
            <span>النقدية في بداية الفترة</span>
            <SignedAmount value={statement.openingCash} bold />
          </div>

          {/* Sections */}
          <ActivitySection section={statement.operating} />
          <ActivitySection section={statement.investing} />
          <ActivitySection section={statement.financing} />

          {/* Net change */}
          <div className="flex justify-between px-3 py-3 border-y-2 border-gray-400 font-bold text-sm bg-gray-50 mt-4">
            <span>صافي التغير في النقدية</span>
            <SignedAmount value={statement.netChange} bold />
          </div>

          {/* Closing */}
          <div className="flex justify-between px-3 py-3 border-2 border-gray-600 font-bold text-base bg-gray-100 mt-2">
            <span>النقدية في نهاية الفترة</span>
            <SignedAmount value={statement.closingCash} bold />
          </div>

          {/* Consistency */}
          <div className={`mt-4 flex items-center gap-2 p-3 rounded-xl text-xs ${
            statement.isConsistent
              ? "bg-emerald-50 border border-emerald-300 text-emerald-800"
              : "bg-rose-50 border border-rose-300 text-rose-800"
          }`}>
            {statement.isConsistent ? (
              <><CheckCircle2 className="w-4 h-4" /> النقدية متسقة ✓</>
            ) : (
              <><AlertCircle className="w-4 h-4" /> تحذير: يوجد اختلاف بين النقدية المحسوبة والنقدية الفعلية</>
            )}
          </div>

          {/* Print */}
          <div className="mt-6 flex justify-end print:hidden">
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

function ActivitySection({ section }: { section: CashFlowSection }) {
  return (
    <div className="mt-4">
      <h3 className="text-sm font-bold bg-gray-100 px-3 py-2 border-y border-gray-300">
        {ACTIVITY_LABELS[section.category]}
      </h3>
      {section.lines.length === 0 ? (
        <p className="text-xs text-gray-500 px-3 py-2">لا توجد حركات</p>
      ) : (
        <div className="mt-2">
          {section.lines.map((line) => (
            <div key={line.accountId} className="flex justify-between text-xs py-1.5 border-b border-gray-200 px-3">
              <span>
                <span className="font-mono text-gray-500 text-[10px] ml-2">{line.code}</span>
                {line.name}
              </span>
              <SignedAmount value={line.amount} />
            </div>
          ))}
        </div>
      )}
      <div className="flex justify-between bg-gray-50 px-3 py-2 border-y border-gray-300 font-bold text-xs mt-2">
        <span>صافي {ACTIVITY_LABELS[section.category]}</span>
        <SignedAmount value={section.total} bold />
      </div>
    </div>
  );
}