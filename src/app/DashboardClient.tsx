"use client";

import Link from "next/link";
import {
  TrendingUp, TrendingDown, Wallet, Landmark, FolderKanban,
  FilePlus, Plus, AlertCircle, ChevronLeft, Activity,
  CheckCircle2, Clock, XCircle,
} from "lucide-react";

const fmt = (n: number) =>
  Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Props = {
  userName: string;
  fiscalYearLabel: string;
  kpi: {
    totalAssets: number;
    cashBalance: number;
    totalRevenue: number;
    totalExpenses: number;
    netSurplus: number;
  };
  alerts: {
    draftEntries: number;
    negativeCashAccounts: { code: string; name: string; balance: number }[];
    fullyDepreciatedAssets: { code: string; name: string }[];
  };
  recentEntries: {
    id: string;
    entryNumber: string;
    date: string;
    description: string | null;
    status: string;
    projectName: string | null;
    total: number;
  }[];
  activeProjects: { id: string; code: string; name: string; budget: number }[];
  monthlyData: { label: string; revenue: number; expenses: number }[];
};

const STATUS_MAP: Record<string, { label: string; cls: string; icon: any }> = {
  POSTED: { label: "مرحّل", cls: "bg-emerald-50 text-emerald-800 border-emerald-200", icon: CheckCircle2 },
  PENDING_REVIEW: { label: "مسودة", cls: "bg-amber-50 text-amber-800 border-amber-200", icon: Clock },
  CANCELLED: { label: "ملغى", cls: "bg-rose-50 text-rose-800 border-rose-200", icon: XCircle },
};

export default function DashboardClient({
  userName, fiscalYearLabel, kpi, alerts, recentEntries, activeProjects, monthlyData,
}: Props) {
  const totalAlerts =
    alerts.draftEntries +
    alerts.negativeCashAccounts.length +
    alerts.fullyDepreciatedAssets.length;

  const maxMonthly = Math.max(
    ...monthlyData.map((d) => Math.max(d.revenue, d.expenses)),
    1
  );

  return (
    <div className="space-y-6">
      {/* ===== Welcome ===== */}
      <div>
        <h1 className="text-2xl font-bold text-content">
          أهلاً {userName} 👋
        </h1>
        <p className="text-xs text-content-secondary mt-1">
          نظرة عامة على الوضع المالي — السنة المالية {fiscalYearLabel}
        </p>
      </div>

      {/* ===== Alerts (لو فيه) ===== */}
      {totalAlerts > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
            <AlertCircle className="w-4 h-4" />
            تنبيهات ({totalAlerts})
          </div>
          {alerts.draftEntries > 0 && (
            <Link href="/journal-entries?status=PENDING_REVIEW"
              className="flex items-center justify-between text-xs text-amber-800 hover:underline">
              <span>📝 {alerts.draftEntries} قيد مسودة محتاج مراجعة</span>
              <ChevronLeft className="w-3.5 h-3.5" />
            </Link>
          )}
          {alerts.negativeCashAccounts.length > 0 && (
            <div className="text-xs text-amber-800">
              ⚠️ {alerts.negativeCashAccounts.length} حساب بنكي رصيده سالب:
              <span className="mr-2">
                {alerts.negativeCashAccounts.map((a) => a.name).join(", ")}
              </span>
            </div>
          )}
          {alerts.fullyDepreciatedAssets.length > 0 && (
            <div className="text-xs text-amber-800">
              🏢 {alerts.fullyDepreciatedAssets.length} أصل وصل قيمة الإنقاذ
            </div>
          )}
        </div>
      )}

      {/* ===== KPI Cards ===== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="إجمالي الأصول"
          value={kpi.totalAssets}
          icon={Landmark}
          color="blue"
        />
        <KpiCard
          label="النقدية والبنوك"
          value={kpi.cashBalance}
          icon={Wallet}
          color="amber"
          negative={kpi.cashBalance < 0}
        />
        <KpiCard
          label="إجمالي الإيرادات (السنة)"
          value={kpi.totalRevenue}
          icon={TrendingUp}
          color="emerald"
        />
        <KpiCard
          label="إجمالي المصروفات (السنة)"
          value={kpi.totalExpenses}
          icon={TrendingDown}
          color="rose"
        />
      </div>

      {/* ===== Net Surplus Banner ===== */}
      <div className={`rounded-2xl border-2 p-5 ${
        kpi.netSurplus >= 0
          ? "bg-emerald-50 border-emerald-300 text-emerald-900"
          : "bg-rose-50 border-rose-300 text-rose-900"
      }`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold opacity-80">
              {kpi.netSurplus >= 0 ? "الفائض" : "العجز"} — السنة المالية {fiscalYearLabel}
            </p>
            <p className="text-3xl font-black mt-1" dir="ltr">
              {kpi.netSurplus >= 0 ? "+" : "−"} {fmt(kpi.netSurplus)} <span className="text-sm font-normal">ج.م</span>
            </p>
          </div>
          <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
            kpi.netSurplus >= 0 ? "bg-emerald-200" : "bg-rose-200"
          }`}>
            {kpi.netSurplus >= 0
              ? <TrendingUp className="w-8 h-8" />
              : <TrendingDown className="w-8 h-8" />}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* ===== Chart: Revenue vs Expenses ===== */}
        <div className="lg:col-span-2 bg-surface-card rounded-2xl border border-border p-5">
          <h2 className="text-sm font-bold text-content mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" />
            الإيرادات vs المصروفات (شهرياً)
          </h2>

          <div className="flex items-end justify-between gap-1 h-48">
            {monthlyData.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex items-end justify-center gap-0.5 h-40">
                  {/* Revenue bar */}
                  <div
                    className="w-1/2 bg-emerald-500 rounded-t hover:opacity-80 transition"
                    style={{ height: `${Math.max((d.revenue / maxMonthly) * 100, 2)}%` }}
                    title={`إيرادات: ${fmt(d.revenue)}`}
                  />
                  {/* Expense bar */}
                  <div
                    className="w-1/2 bg-rose-500 rounded-t hover:opacity-80 transition"
                    style={{ height: `${Math.max((d.expenses / maxMonthly) * 100, 2)}%` }}
                    title={`مصروفات: ${fmt(d.expenses)}`}
                  />
                </div>
                <span className="text-[10px] text-content-muted">{d.label}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-center gap-4 mt-3 text-[10px]">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> إيرادات
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500" /> مصروفات
            </span>
          </div>
        </div>

        {/* ===== Quick Actions ===== */}
        <div className="bg-surface-card rounded-2xl border border-border p-5">
          <h2 className="text-sm font-bold text-content mb-4 flex items-center gap-2">
            <Plus className="w-4 h-4 text-primary" />
            إجراءات سريعة
          </h2>
          <div className="space-y-2">
            <QuickAction href="/journal-entries/new" icon={FilePlus} label="قيد يومي جديد" color="emerald" />
            <QuickAction href="/projects" icon={FolderKanban} label="إدارة المشاريع" color="blue" />
            <QuickAction href="/accounts" icon={Landmark} label="شجرة الحسابات" color="amber" />
            <QuickAction href="/reports/income-expense" icon={TrendingUp} label="القوائم المالية" color="purple" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* ===== Recent Entries ===== */}
        <div className="bg-surface-card rounded-2xl border border-border p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-content">آخر القيود اليومية</h2>
            <Link href="/journal-entries" className="text-xs text-primary font-bold hover:underline flex items-center gap-1">
              عرض الكل <ChevronLeft className="w-3 h-3" />
            </Link>
          </div>

          {recentEntries.length === 0 ? (
            <p className="text-xs text-content-muted text-center py-6">لا توجد قيود بعد</p>
          ) : (
            <div className="space-y-2">
              {recentEntries.map((e) => {
                const st = STATUS_MAP[e.status] ?? STATUS_MAP.PENDING_REVIEW;
                const Icon = st.icon;
                return (
                  <Link
                    key={e.id}
                    href={`/journal-entries/${e.id}`}
                    className="flex items-center justify-between p-2 rounded-lg hover:bg-surface-muted transition"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <Icon className="w-3.5 h-3.5 text-content-muted flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate">
                          {e.description || e.entryNumber}
                        </p>
                        <p className="text-[10px] text-content-muted">
                          {new Date(e.date).toLocaleDateString("ar-EG")}
                          {e.projectName && ` · ${e.projectName}`}
                        </p>
                      </div>
                    </div>
                    <div className="text-left flex-shrink-0">
                      <p className="text-xs font-mono font-bold" dir="ltr">
                        {fmt(e.total)}
                      </p>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* ===== Active Projects ===== */}
        <div className="bg-surface-card rounded-2xl border border-border p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-content">المشاريع النشطة</h2>
            <Link href="/projects" className="text-xs text-primary font-bold hover:underline flex items-center gap-1">
              عرض الكل <ChevronLeft className="w-3 h-3" />
            </Link>
          </div>

          {activeProjects.length === 0 ? (
            <p className="text-xs text-content-muted text-center py-6">لا توجد مشاريع نشطة</p>
          ) : (
            <div className="space-y-2">
              {activeProjects.map((p) => (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-surface-muted transition"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold truncate">{p.name}</p>
                    <p className="text-[10px] text-content-muted font-mono">{p.code}</p>
                  </div>
                  <p className="text-xs font-mono font-bold text-content-secondary" dir="ltr">
                    {fmt(p.budget)} <span className="text-[9px] font-normal">ج.م</span>
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============ Subcomponents ============

function KpiCard({
  label, value, icon: Icon, color, negative,
}: {
  label: string;
  value: number;
  icon: any;
  color: "emerald" | "rose" | "blue" | "amber" | "purple";
  negative?: boolean;
}) {
  const colorClasses = {
    emerald: "bg-emerald-50 text-emerald-700",
    rose: "bg-rose-50 text-rose-700",
    blue: "bg-blue-50 text-blue-700",
    amber: "bg-amber-50 text-amber-700",
    purple: "bg-purple-50 text-purple-700",
  };

  return (
    <div className="bg-surface-card rounded-2xl border border-border p-5">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-content-secondary">{label}</p>
          <p className={`text-2xl font-black mt-1 ${negative ? "text-rose-700" : "text-content"}`} dir="ltr">
            {fmt(value)}
            <span className="text-xs font-normal text-content-muted ml-1">ج.م</span>
          </p>
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${colorClasses[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

function QuickAction({
  href, icon: Icon, label, color,
}: {
  href: string;
  icon: any;
  label: string;
  color: "emerald" | "blue" | "amber" | "purple";
}) {
  const colorClasses = {
    emerald: "text-emerald-700 bg-emerald-50 group-hover:bg-emerald-100",
    blue: "text-blue-700 bg-blue-50 group-hover:bg-blue-100",
    amber: "text-amber-700 bg-amber-50 group-hover:bg-amber-100",
    purple: "text-purple-700 bg-purple-50 group-hover:bg-purple-100",
  };

  return (
    <Link
      href={href}
      className="flex items-center gap-2 p-2.5 rounded-xl hover:bg-surface-muted transition group"
    >
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${colorClasses[color]}`}>
        <Icon className="w-4 h-4" />
      </div>
      <span className="text-xs font-semibold text-content flex-1">{label}</span>
      <ChevronLeft className="w-3.5 h-3.5 text-content-muted group-hover:text-content transition" />
    </Link>
  );
}