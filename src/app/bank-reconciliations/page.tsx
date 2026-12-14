import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Plus, FileText, CheckCircle2, Clock } from "lucide-react";
import { bankReconciliationService } from "@/services/bank-reconciliation.service";
import { prisma } from "@/lib/prisma";

const fmt = (n: number) => Number(n).toLocaleString("en-US", { minimumFractionDigits: 2 });

export default async function BankReconciliationsListPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const reconciliations = await bankReconciliationService.list();
  const now = new Date();
  const currentFiscalYear = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;

  return (
    <AppLayout title="التسويات البنكية">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-content">التسويات البنكية</h1>
            <p className="text-xs text-content-secondary mt-1">
              {reconciliations.length} تسوية
            </p>
          </div>
          <Link
            href="/bank-reconciliations/new"
            className="flex items-center gap-2 px-4 py-2.5 text-primary-on text-xs font-bold rounded-xl shadow"
            style={{ backgroundColor: "var(--theme-primary)" }}
          >
            <Plus className="w-4 h-4" /> تسوية جديدة
          </Link>
        </div>

        {reconciliations.length === 0 ? (
          <div className="bg-surface-card border border-dashed border-border rounded-2xl p-12 text-center">
            <FileText className="w-12 h-12 mx-auto text-content-muted mb-3" />
            <h3 className="text-sm font-bold text-content">لا توجد تسويات بعد</h3>
            <p className="text-xs text-content-secondary mt-1">
              ابدأ بتسوية جديدة لمطابقة رصيد البنك مع الدفاتر
            </p>
          </div>
        ) : (
          <div className="bg-surface-card border border-border rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-surface-muted text-xs text-content-secondary">
                <tr>
                  <th className="px-4 py-3 text-right">الحساب</th>
                  <th className="px-4 py-3 text-right">الفترة</th>
                  <th className="px-4 py-3 text-right">رصيد البنك</th>
                  <th className="px-4 py-3 text-right">رصيد الدفاتر</th>
                  <th className="px-4 py-3 text-right">الفرق</th>
                  <th className="px-4 py-3 text-right">الحالة</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {reconciliations.map((r) => {
                  const diff = Number(r.adjustedBankBalance) - Number(r.adjustedBookBalance);
                  return (
                    <tr key={r.id} className="hover:bg-surface-muted/40">
                      <td className="px-4 py-3">
                        <div className="text-xs font-semibold">{r.account.name}</div>
                        <div className="text-[10px] text-content-muted font-mono">{r.account.code}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {r.fiscalYear}/{r.fiscalYear + 1} — {r.periodType}
                      </td>
                      <td className="px-4 py-3 text-xs font-mono" dir="rtl">
                        {fmt(r.adjustedBankBalance)}
                      </td>
                      <td className="px-4 py-3 text-xs font-mono" dir="rtl">
                        {fmt(r.adjustedBookBalance)}
                      </td>
                      <td className="px-4 py-3 text-xs font-mono" dir="rtl">
                        {r.isBalanced ? (
                          <span className="text-emerald-700">0.00</span>
                        ) : (
                          <span className="text-rose-700">{fmt(diff)}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {r.status === "COMPLETED" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> مكتملة
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            <Clock className="w-3 h-3" /> مسودة
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Link href={`/bank-reconciliations/${r.id}`}
                          className="text-xs font-bold text-primary hover:underline">
                          عرض
                        </Link>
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