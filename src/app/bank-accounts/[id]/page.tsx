import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { bankAccountService } from "@/services/bank-account.service";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  Landmark, Wallet, ArrowRight, FileText, Edit2,
  TrendingUp, TrendingDown, Calendar, User,Lock,Unlock
} from "lucide-react";
import { STATUS_LABELS, CURRENCY_LABELS, ACCOUNT_TYPE_LABELS } from "@/types/bank-accounts";
import { suspendBankAccountAction, activateBankAccountAction } from "@/app/actions/bank-accounts";
import { AccountStatusButton } from "./AccountStatusButton";   

const fmt = (n: number) =>
  Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Props = { params: Promise<{ id: string }> };

export default async function BankAccountDetailPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;

  let account;
  try {
    account = await bankAccountService.getById(id);
  } catch {
    notFound();
  }

  // جلب آخر 10 حركات على الحساب
  const recentMovements = await prisma.journalEntryLine.findMany({
    where: {
      accountId: account.chartAccountId,
      journalEntry: { status: "POSTED" },
    },
    include: {
      journalEntry: {
        select: {
          id: true,
          entryNumber: true,
          date: true,
          description: true,
          project: { select: { name: true } },
        },
      },
    },
    orderBy: { journalEntry: { date: "desc" } },
    take: 10,
  });

  // جلب التسويات
  const reconciliations = await prisma.bankReconciliation.findMany({
    where: { accountId: account.chartAccountId },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  const Icon = account.accountType === "BANK" ? Landmark : Wallet;

  return (
    <AppLayout title={account.name}>
      <div className="space-y-5 max-w-6xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-14 h-14 rounded-2xl bg-primary-container text-primary flex items-center justify-center flex-shrink-0">
              <Icon className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-content">{account.name}</h1>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  account.status === "ACTIVE"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : account.status === "SUSPENDED"
                    ? "bg-amber-50 text-amber-800 border-amber-200"
                    : "bg-gray-100 text-gray-700 border-gray-200"
                }`}>
                  {STATUS_LABELS[account.status as keyof typeof STATUS_LABELS]}
                </span>
                <span className="px-2 py-0.5 rounded bg-surface-muted text-content-secondary text-[10px] font-bold border border-border">
                  {ACCOUNT_TYPE_LABELS[account.accountType as keyof typeof ACCOUNT_TYPE_LABELS]}
                </span>
              </div>
              <p className="text-xs text-content-secondary mt-1">
                شجرة الحسابات:{" "}
                <span className="font-mono font-bold">{account.chartAccount.code}</span> —{" "}
                {account.chartAccount.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href="/bank-accounts"
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-content-secondary hover:bg-surface-muted rounded-xl"
            >
              <ArrowRight className="w-3.5 h-3.5" /> القائمة
            </Link>
            <Link
              href={`/bank-accounts/${account.id}/edit`}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-primary bg-primary-container border border-border rounded-xl hover:opacity-90"
            >
              <Edit2 className="w-3.5 h-3.5" /> تعديل
            </Link>
             <Link
    href={`/bank-accounts/${account.id}/statement`}
    className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded-xl hover:bg-blue-100"
  >
    <FileText className="w-3.5 h-3.5" /> كشف حساب
  </Link>

<AccountStatusButton accountId={account.id} status={account.status} />

            <Link
              href={`/bank-reconciliations/new?accountId=${account.chartAccountId}`}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-primary-on rounded-xl shadow"
              style={{ backgroundColor: "var(--theme-primary)" }}
            >
              <FileText className="w-3.5 h-3.5" /> تسوية بنكية
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="الرصيد الحالي"
            value={account.currentBalance}
            currency={account.currency}
            color={account.currentBalance < 0 ? "rose" : "emerald"}
          />
          <StatCard
            label="الرصيد الافتتاحي"
            value={account.openingBalance}
            currency={account.currency}
            color="blue"
            subtitle={account.openingBalanceDate ? new Date(account.openingBalanceDate).toLocaleDateString("ar-EG") : undefined}
          />
          {account.maxCashLimit && (
            <StatCard
              label="حد الصرف"
              value={account.maxCashLimit}
              currency={account.currency}
              color="amber"
            />
          )}
          <StatCard
            label="عدد التسويات"
            value={reconciliations.length}
            color="purple"
            subtitle={`آخر: ${reconciliations[0] ? new Date(reconciliations[0].createdAt).toLocaleDateString("ar-EG") : "—"}`}
            isCount
          />
        </div>

        {/* Account Info */}
        <div className="bg-surface-card rounded-2xl border border-border p-5">
          <h2 className="text-sm font-bold text-content mb-4 border-b border-border pb-2">
            بيانات الحساب
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {account.bankName && (
              <InfoRow icon={Landmark} label="البنك" value={account.bankName} />
            )}
            {account.branchName && (
              <InfoRow icon={Landmark} label="الفرع" value={account.branchName} />
            )}
            {account.accountNumber && (
              <InfoRow icon={FileText} label="رقم الحساب" value={account.accountNumber} mono />
            )}
            {account.iban && (
              <InfoRow icon={FileText} label="IBAN" value={account.iban} mono />
            )}
            {account.swiftCode && (
              <InfoRow icon={FileText} label="SWIFT" value={account.swiftCode} mono />
            )}
            {account.cashierName && (
              <InfoRow icon={User} label="أمين الصندوق" value={account.cashierName} />
            )}
            <InfoRow icon={Landmark} label="العملة" value={CURRENCY_LABELS[account.currency as keyof typeof CURRENCY_LABELS]} />
            {account.notes && (
              <InfoRow icon={FileText} label="ملاحظات" value={account.notes} colSpan />
            )}
          </div>
        </div>

        {/* Recent Movements */}
        <div className="bg-surface-card rounded-2xl border border-border overflow-hidden">
          <div className="px-5 py-3 border-b border-border flex justify-between items-center">
            <h2 className="text-sm font-bold text-content">آخر الحركات</h2>
            <Link
              href={`/journal-entries?accountId=${account.chartAccountId}`}
              className="text-xs text-primary font-bold hover:underline"
            >
              عرض الكل
            </Link>
          </div>

          {recentMovements.length === 0 ? (
            <p className="p-8 text-center text-xs text-content-muted">
              لا توجد حركات على هذا الحساب بعد
            </p>
          ) : (
            <table className="w-full text-xs">
              <thead className="bg-surface-muted text-content-secondary text-[11px]">
                <tr>
                  <th className="px-4 py-2 text-right">التاريخ</th>
                  <th className="px-4 py-2 text-right">رقم القيد</th>
                  <th className="px-4 py-2 text-right">الوصف</th>
                  <th className="px-4 py-2 text-right">المشروع</th>
                  <th className="px-4 py-2 text-right">مدين</th>
                  <th className="px-4 py-2 text-right">دائن</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recentMovements.map((l) => (
                  <tr key={l.id} className="hover:bg-surface-muted/30">
                    <td className="px-4 py-2 text-[11px]">
                      {new Date(l.journalEntry.date).toLocaleDateString("ar-EG")}
                    </td>
                    <td className="px-4 py-2">
                      <Link
                        href={`/journal-entries/${l.journalEntry.id}`}
                        className="font-mono text-[11px] text-primary hover:underline"
                      >
                        {l.journalEntry.entryNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-2 text-[11px] max-w-[200px] truncate">
                      {l.description || l.journalEntry.description || "—"}
                    </td>
                    <td className="px-4 py-2 text-[11px] text-content-secondary">
                      {l.journalEntry.project?.name || "—"}
                    </td>
                    <td className="px-4 py-2 font-mono text-[11px] text-rose-700 text-left" dir="ltr">
                      {l.type === "DEBIT" ? fmt(Number(l.amount)) : "—"}
                    </td>
                    <td className="px-4 py-2 font-mono text-[11px] text-emerald-700 text-left" dir="ltr">
                      {l.type === "CREDIT" ? fmt(Number(l.amount)) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Reconciliations */}
        {reconciliations.length > 0 && (
          <div className="bg-surface-card rounded-2xl border border-border overflow-hidden">
            <div className="px-5 py-3 border-b border-border">
              <h2 className="text-sm font-bold text-content">آخر التسويات البنكية</h2>
            </div>
            <table className="w-full text-xs">
              <thead className="bg-surface-muted text-content-secondary text-[11px]">
                <tr>
                  <th className="px-4 py-2 text-right">الفترة</th>
                  <th className="px-4 py-2 text-right">رصيد البنك</th>
                  <th className="px-4 py-2 text-right">رصيد الدفاتر</th>
                  <th className="px-4 py-2 text-right">الفرق</th>
                  <th className="px-4 py-2 text-right">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {reconciliations.map((r) => {
                  const diff = Number(r.adjustedBankBalance) - Number(r.adjustedBookBalance);
                  return (
                    <tr key={r.id} className="hover:bg-surface-muted/30">
                      <td className="px-4 py-2 text-[11px]">
                        {r.fiscalYear}/{r.fiscalYear + 1} — {r.periodType}
                      </td>
                      <td className="px-4 py-2 font-mono text-[11px] text-left" dir="ltr">
                        {fmt(Number(r.adjustedBankBalance))}
                      </td>
                      <td className="px-4 py-2 font-mono text-[11px] text-left" dir="ltr">
                        {fmt(Number(r.adjustedBookBalance))}
                      </td>
                      <td className="px-4 py-2 font-mono text-[11px] text-left" dir="ltr">
                        <span className={Math.abs(diff) < 0.01 ? "text-emerald-700" : "text-rose-700"}>
                          {fmt(diff)}
                        </span>
                      </td>
                      <td className="px-4 py-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          r.status === "COMPLETED"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}>
                          {r.status === "COMPLETED" ? "مكتملة" : "مسودة"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

// ============ Subcomponents ============

function StatCard({
  label, value, currency, color, subtitle, isCount,
}: {
  label: string;
  value: number;
  currency?: string;
  color: "emerald" | "rose" | "blue" | "amber" | "purple";
  subtitle?: string;
  isCount?: boolean;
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
      <p className="text-xs text-content-secondary">{label}</p>
      <p className={`text-2xl font-black mt-1 ${colorClasses[color].split(" ")[1]}`} dir="ltr">
        {isCount ? value : fmt(value)}
        {currency && <span className="text-xs font-normal text-content-muted ml-1">{currency}</span>}
      </p>
      {subtitle && <p className="text-[10px] text-content-muted mt-1">{subtitle}</p>}
    </div>
  );
}

function InfoRow({
  icon: Icon, label, value, mono, colSpan,
}: {
  icon: any;
  label: string;
  value: string;
  mono?: boolean;
  colSpan?: boolean;
}) {
  return (
    <div className={`flex items-center gap-2 ${colSpan ? "sm:col-span-2 lg:col-span-3" : ""}`}>
      <div className="w-7 h-7 rounded-lg bg-surface-muted flex items-center justify-center flex-shrink-0">
        <Icon className="w-3.5 h-3.5 text-content-secondary" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] text-content-muted">{label}</p>
        <p className={`text-xs font-semibold text-content truncate ${mono ? "font-mono" : ""}`} dir={mono ? "ltr" : undefined}>
          {value}
        </p>
      </div>
    </div>
  );
}