"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Building2, Plus, CheckCircle2, Layers, FileText, X,
  Loader2, ArrowRight, CheckCircle, Clock, XCircle,
  Eye, TrendingUp, TrendingDown,Edit2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { addProjectBankAccountAction } from "@/app/actions/projects";
import {AttachmentList} from "@/components/attachments/AttachmentList"

const fmt = (n: number) =>
  Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "نشط ومفعل",
  COMPLETED: "مكتمل",
  ON_HOLD: "متوقف",
  CANCELLED: "ملغى",
};

const ENTRY_STATUS_MAP: Record<string, { label: string; cls: string; icon: any }> = {
  POSTED: { label: "مرحّل", cls: "bg-emerald-50 text-emerald-800 border-emerald-200", icon: CheckCircle },
  PENDING_REVIEW: { label: "مسودة", cls: "bg-amber-50 text-amber-800 border-amber-200", icon: Clock },
  CANCELLED: { label: "ملغى", cls: "bg-rose-50 text-rose-800 border-rose-200", icon: XCircle },
};

const TYPE_LABELS: Record<string, string> = {
  ASSET: "أصول",
  LIABILITY: "التزامات",
  EQUITY: "حقوق ملكية",
  REVENUE: "إيرادات",
  EXPENSE: "مصروفات",
};

type Props = {
  project: any;
  kpi: any;
  journalEntries: any[];
   banks: { id: string; name: string; code: string | null }[];
    attachments: any[]; 
};

export default function ProjectDetailsClient({ project, kpi, journalEntries,  banks , attachments,  }: Props) {
  const [activeTab, setActiveTab] = useState<"banks" | "journal" | "accounts" | "docs">("banks");
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold text-content">{project.name}</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
              ● {STATUS_LABELS[project.status] ?? project.status}
            </span>
            <span className="px-2 py-0.5 rounded text-xs font-mono bg-surface-muted text-content-secondary border border-border">
              {project.code}
            </span>
          </div>
          <p className="text-xs text-content-secondary mt-1">
            التصنيف: <span className="font-semibold text-content">{project.category ?? "—"}</span>
            {" | "}السنة المالية: <span className="font-semibold text-content">{project.fiscalYear ?? "—"}</span>
            {" | "}مدير المشروع: <span className="font-semibold text-content">{project.manager?.name ?? "—"}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-surface-card hover:bg-surface-muted border border-border text-primary text-xs font-bold rounded-xl shadow-sm transition"
          >
            <Building2 className="w-4 h-4" />
            <span>+ ربط حساب بنكي</span>
          </button> */}
          <Link
  href={`/projects/${project.id}/edit`}
  className="flex items-center gap-2 px-4 py-2.5 bg-surface-card border border-border text-primary text-xs font-bold rounded-xl shadow-sm"
>
  <Edit2 className="w-4 h-4" />
  <span>تعديل</span>
</Link>
          <Link
            href={`/journal-entries/new?projectId=${project.id}`}
            className="flex items-center gap-2 px-5 py-2.5 text-primary-on text-xs font-bold rounded-xl shadow-sm hover:opacity-90 transition"
            style={{ backgroundColor: "var(--theme-primary)" }}
          >
            <Plus className="w-4 h-4" />
            <span>+ قيد يومي للمشروع</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="إجمالي الموازنة" value={kpi.budget} badge="مغطاة 100%" badgeColor="emerald" />
        <KpiCard
          label="المصروفات المنفذة"
          value={kpi.expenses}
          progress={kpi.expensePercentage}
          progressLabel={`${kpi.expensePercentage.toFixed(1)}%`}
        />
        <KpiCard label="الرصيد المتبقي" value={kpi.balance} valueColor="emerald" />
        {/* <KpiCard label="مؤشر الاتزان" value={0} badge="موزونة 100%" badgeColor="emerald" icon={CheckCircle2} /> */}
      </div>

      {/* Tabs */}
      <div className="border-b border-border flex items-center gap-2 text-xs font-bold overflow-x-auto">
        {/* <TabButton active={activeTab === "banks"} onClick={() => setActiveTab("banks")}
          icon={Building2} label={`الحسابات البنكية (${project.bankAccounts?.length ?? 0})`} /> */}
        <TabButton active={activeTab === "journal"} onClick={() => setActiveTab("journal")}
          icon={FileText} label={`قيود اليومية (${kpi.journalEntriesCount})`} />
        <TabButton active={activeTab === "accounts"} onClick={() => setActiveTab("accounts")}
          icon={Layers} label={`بنود الشجرة (${kpi.chartAccountsCount})`} />
        <TabButton active={activeTab === "docs"} onClick={() => setActiveTab("docs")}
          icon={FileText} label="الوثائق" />
      </div>

      {/* ============ Tab: Banks ============ */}
      {/* {activeTab === "banks" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(project.bankAccounts?.length ?? 0) === 0 ? (
            <EmptyState
              message="لا توجد حسابات بنكية مرتبطة بهذا المشروع"
              actionLabel="+ ربط حساب بنكي"
              onAction={() => setIsModalOpen(true)}
            />
          ) : (
            project.bankAccounts.map((account: any) => (
              <BankAccountCard key={account.id} account={account} />
            ))
          )}
        </div>
      )} */}

      {/* ============ Tab: Journal ============ */}
      {activeTab === "journal" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Link
              href={`/journal-entries/new?projectId=${project.id}`}
              className="flex items-center gap-2 px-4 py-2 text-primary-on text-xs font-bold rounded-xl shadow"
              style={{ backgroundColor: "var(--theme-primary)" }}
            >
              <Plus className="w-3.5 h-3.5" /> قيد جديد للمشروع
            </Link>
          </div>

          {journalEntries.length === 0 ? (
            <EmptyState message="لا توجد قيود لهذا المشروع بعد" actionLabel="+ قيد جديد" href={`/journal-entries/new?projectId=${project.id}`} />
          ) : (
            <div className="bg-surface-card rounded-2xl border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-surface-muted text-content-secondary text-[11px]">
                    <tr>
                      <th className="px-3 py-2.5 text-right">التاريخ</th>
                      <th className="px-3 py-2.5 text-right">رقم القيد</th>
                      <th className="px-3 py-2.5 text-right">الوصف</th>
                      <th className="px-3 py-2.5 text-right">المبلغ</th>
                      <th className="px-3 py-2.5 text-right">الحالة</th>
                      <th className="px-3 py-2.5"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {journalEntries.map((entry) => {
                      const st = ENTRY_STATUS_MAP[entry.status] ?? ENTRY_STATUS_MAP.PENDING_REVIEW;
                      const StatusIcon = st.icon;
                      return (
                        <tr key={entry.id} className="hover:bg-surface-muted/40">
                          <td className="px-3 py-2 text-[11px]">
                            {new Date(entry.date).toLocaleDateString("ar-EG")}
                          </td>
                          <td className="px-3 py-2">
                            <Link href={`/journal-entries/${entry.id}`}
                              className="font-mono text-[11px] font-bold text-primary hover:underline">
                              {entry.entryNumber}
                            </Link>
                          </td>
                          <td className="px-3 py-2 text-[11px] max-w-[300px] truncate">
                            {entry.description || "—"}
                          </td>
                          <td className="px-3 py-2 font-mono text-[11px] font-bold text-left" dir="ltr">
                            {fmt(entry.totalAmount)}
                          </td>
                          <td className="px-3 py-2">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${st.cls}`}>
                              <StatusIcon className="w-3 h-3" /> {st.label}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-center">
                            <Link href={`/journal-entries/${entry.id}`}
                              className="text-primary hover:bg-primary-container p-1 rounded">
                              <Eye className="w-3.5 h-3.5" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============ Tab: Accounts ============ */}
      {activeTab === "accounts" && (
        <div className="space-y-4">
          {(!project.accountCharts || project.accountCharts.length === 0) ? (
            <EmptyState
              message="لا توجد بنود شجرة مرتبطة بهذا المشروع"
              actionLabel="إدارة بنود المشروع"
              href={`/projects/${project.id}/edit`}
            />
          ) : (
            <div className="bg-surface-card rounded-2xl border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-surface-muted text-content-secondary text-[11px]">
                    <tr>
                      <th className="px-3 py-2.5 text-right">الكود</th>
                      <th className="px-3 py-2.5 text-right">اسم الحساب</th>
                      <th className="px-3 py-2.5 text-right">النوع</th>
                      <th className="px-3 py-2.5 text-right">الطبيعة</th>
                      <th className="px-3 py-2.5 text-right">الرصيد</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {project.accountCharts.map((acc: any) => (
                      <tr key={acc.id} className="hover:bg-surface-muted/40">
                        <td className="px-3 py-2 font-mono text-[11px]">{acc.code}</td>
                        <td className="px-3 py-2 text-[11px] text-right font-semibold" >
                          {acc.name}
                        </td>
                        <td className="px-3 py-2">
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-muted border border-border">
                            {TYPE_LABELS[acc.type] ?? acc.type}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-[10px]">
                          {acc.nature === "DEBIT" ? "مدين" : "دائن"}
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] font-bold text-right" dir="ltr">
                          <span className={acc.balance < 0 ? "text-rose-700" : "text-content"}>
                            {fmt(acc.balance)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============ Tab: Docs ============ */}
      {activeTab === "docs" && (
        // <EmptyState message="الوثائق — قيد التنفيذ" />
         <AttachmentList
    projectId={project.id}
    initialAttachments={attachments}
    title="وثائق المشروع"
  />
      )}

      {/* Modal */}
      {isModalOpen && (
        <AddBankAccountModal projectId={project.id}  banks={banks}  onClose={() => setIsModalOpen(false)} />
      )}
    </div>
  );
}

// ============ Subcomponents ============

function KpiCard({ label, value, badge, badgeColor, progress, progressLabel, valueColor, icon: Icon }: any) {
  return (
    <div className="bg-surface-card p-5 rounded-2xl border border-border shadow-sm">
      <span className="text-xs font-semibold text-content-secondary">{label}</span>
      <div className={`text-2xl font-black mt-1 ${valueColor === "emerald" ? "text-emerald-700" : "text-content"}`} dir="ltr">
        {fmt(value)} <span className="text-xs font-normal text-content-muted">ج.م</span>
      </div>
      {progress !== undefined && (
        <div className="mt-2">
          <div className="flex justify-between text-[10px] mb-1">
            <span className="text-content-muted">نسبة التنفيذ</span>
            <span className="font-bold text-rose-700">{progressLabel}</span>
          </div>
          <div className="w-full h-1.5 bg-surface-muted rounded-full overflow-hidden">
            <div className="h-full bg-rose-600 rounded-full" style={{ width: `${Math.min(progress, 100)}%` }} />
          </div>
        </div>
      )}
      {badge && (
        <span className={`inline-flex items-center gap-1 mt-2 text-[11px] font-bold px-2 py-0.5 rounded border ${
          badgeColor === "emerald" ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-amber-50 text-amber-800 border-amber-200"
        }`}>
          {Icon && <Icon className="w-3 h-3" />} {badge}
        </span>
      )}
    </div>
  );
}

function TabButton({ active, onClick, icon: Icon, label }: any) {
  return (
    <button onClick={onClick}
      className={cn(
        "pb-3 px-4 flex items-center gap-2 border-b-2 whitespace-nowrap transition",
        active ? "border-primary text-primary" : "border-transparent text-content-muted hover:text-content"
      )}>
      <Icon className="w-4 h-4" /> {label}
    </button>
  );
}

function EmptyState({ message, actionLabel, onAction, href }: any) {
  return (
    <div className="col-span-full p-8 text-center border border-dashed border-border rounded-xl space-y-3">
      <p className="text-sm text-content-muted">{message}</p>
      {actionLabel && (onAction || href) && (
        href ? (
          <Link href={href} className="inline-flex items-center gap-2 px-4 py-2 text-primary-on text-xs font-bold rounded-xl"
            style={{ backgroundColor: "var(--theme-primary)" }}>
            {actionLabel}
          </Link>
        ) : (
          <button onClick={onAction} className="inline-flex items-center gap-2 px-4 py-2 text-primary-on text-xs font-bold rounded-xl"
            style={{ backgroundColor: "var(--theme-primary)" }}>
            {actionLabel}
          </button>
        )
      )}
    </div>
  );
}

function BankAccountCard({ account }: any) {
  const status = account.status ?? "ACTIVE";
  const statusClass = status === "ACTIVE" ? "bg-emerald-50 text-emerald-800 border-emerald-200"
    : status === "PENDING" ? "bg-amber-50 text-amber-800 border-amber-200"
    : "bg-rose-50 text-rose-800 border-rose-200";

  return (
    <div className="bg-surface-card rounded-2xl border border-border shadow-sm p-5 space-y-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-content">{account.accountName}</h4>
            <p className="text-xs text-content-secondary">
              {account.bankName}{account.branchName && ` - ${account.branchName}`}
            </p>
          </div>
        </div>
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusClass}`}>
          {status === "ACTIVE" ? "نشط" : status === "PENDING" ? "قيد المراجعة" : "مجمد"}
        </span>
      </div>

      <div className="bg-surface-muted p-3 rounded-xl border border-border space-y-1.5 text-xs">
        <div className="flex justify-between">
          <span className="text-content-muted">رقم الحساب:</span>
          <span className="font-mono font-bold" dir="ltr">{account.accountNumber}</span>
        </div>
        {account.iban && (
          <div className="flex justify-between">
            <span className="text-content-muted">IBAN:</span>
            <span className="font-mono text-[11px]" dir="ltr">{account.iban}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-content-muted">العملة:</span>
          <span className="font-bold">{account.currency}</span>
        </div>
        {account.accountChart && (
          <div className="flex justify-between">
            <span className="text-content-muted">حساب الشجرة:</span>
            <span className="font-mono text-[11px]">{account.accountChart.code} — {account.accountChart.name}</span>
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-border flex items-center justify-between">
        <div>
          <span className="text-[11px] text-content-muted block">الرصيد</span>
          <strong className="text-base font-black text-content" dir="ltr">
            {fmt(Number(account.balance ?? 0))} {account.currency}
          </strong>
        </div>
     <Link
  href={`/projects/${account.projectId}/bank-accounts/${account.id}/statement`}
  className="flex items-center gap-1 text-xs font-bold text-primary hover:underline"
>
  كشف الحساب <ArrowRight className="w-3.5 h-3.5" />
</Link>
      </div>
    </div>
  );
}

function AddBankAccountModal({ projectId, onClose , banks}: { projectId: string; onClose: () => void; banks: { id: string; name: string; code: string | null }[]; }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    accountName: "",
    bankName: banks[0]?.name ?? "", 
    branchName: "",
    accountNumber: "",
    iban: "",
    currency: "EGP",
    status: "ACTIVE",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    const result = await addProjectBankAccountAction(projectId, form);
    setIsSubmitting(false);
    if (!result.ok) { setError(result.error); return; }
    onClose();
    window.location.reload();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-surface-card w-full max-w-xl rounded-2xl shadow-2xl border border-border overflow-hidden">
        <div className="p-5 border-b border-border flex items-center justify-between bg-surface-muted">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary-container text-primary flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-content">إضافة حساب بنكي جديد</h3>
              <p className="text-[11px] text-content-muted">ربط الحساب البنكي بالمشروع</p>
            </div>
          </div>
          <button onClick={onClose} className="text-content-muted hover:bg-surface-muted p-1.5 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-bold">اسم الحساب *</label>
                <input type="text" required value={form.accountName}
                  onChange={(e) => setForm({ ...form, accountName: e.target.value })}
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
                  placeholder="حساب المشروع الوقفي" />
              </div>
            {/* اسم البنك — من الداتابيز */}
              <div className="space-y-1.5">
                <label className="font-bold">اسم البنك *</label>
                <select
                  value={form.bankName}
                  onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
                  required
                >
                  {banks.length === 0 ? (
                    <option value="">لا توجد بنوك — أضف من الإعدادات</option>
                  ) : (
                    banks.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}{b.code ? ` (${b.code})` : ""}
                      </option>
                    ))
                  )}
                </select>
                {banks.length === 0 && (
                  <p className="text-[10px] text-amber-700">
                    ⚠️ اذهب إلى{" "}
                    <Link href="/settings/banks" className="underline font-bold">
                      إدارة البنوك
                    </Link>{" "}
                    وأضف بنك أولاً
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="font-bold">رقم الحساب *</label>
                <input type="text" required value={form.accountNumber}
                  onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono" dir="ltr" />
              </div>
              <div className="space-y-1.5">
                <label className="font-bold">الفرع</label>
                <input type="text" value={form.branchName}
                  onChange={(e) => setForm({ ...form, branchName: e.target.value })}
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <label className="font-bold">العملة</label>
                <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
                  <option value="EGP">جنيه مصري</option>
                  <option value="USD">دولار</option>
                  <option value="SAR">ريال سعودي</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="font-bold">الحالة</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
                  <option value="ACTIVE">نشط</option>
                  <option value="PENDING">قيد المراجعة</option>
                  <option value="SUSPENDED">مجمد</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="font-bold">IBAN</label>
              <input type="text" value={form.iban}
                onChange={(e) => setForm({ ...form, iban: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono" dir="ltr" />
            </div>
            {error && <p className="text-xs text-danger font-bold">{error}</p>}
          </div>
          <div className="p-5 border-t border-border bg-surface-muted flex items-center justify-between">
            <button type="submit"   disabled={isSubmitting || banks.length === 0}
              className="px-6 py-2.5 text-primary-on font-bold rounded-xl shadow disabled:opacity-50"
              style={{ backgroundColor: "var(--theme-primary)" }}>
              {isSubmitting ? "جاري الحفظ..." : "حفظ واعتماد ✓"}
            </button>
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-content-secondary font-semibold hover:bg-surface-card rounded-xl">
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}