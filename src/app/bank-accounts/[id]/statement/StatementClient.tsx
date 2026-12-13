"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Printer, ArrowRight, FileText, Calendar } from "lucide-react";

const fmt = (n: number) =>
  Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Props = {
  account: {
    id: string;
    name: string;
    accountNumber?: string | null;
    iban?: string | null;
    chartAccountCode: string;
    chartAccountName: string;
    currency: string;
  };
  defaultFrom: string;
  defaultTo: string;
  openingBalance: number;
  movements: Array<{
    id: string;
    date: string;
    entryId: string;
    entryNumber: string;
    description: string;
    projectName: string | null;
    debit: number;
    credit: number;
  }>;
};

export default function StatementClient({
  account, defaultFrom, defaultTo, openingBalance, movements,
}: Props) {
  const router = useRouter();
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(defaultTo);

  const applyFilter = () => {
    router.push(`/bank-accounts/${account.id}/statement?from=${from}&to=${to}`);
  };

  // حساب الرصيد التراكمي
  let runningBalance = openingBalance;
  const rows = movements.map((m) => {
    runningBalance = runningBalance + m.debit - m.credit;
    return { ...m, balance: runningBalance };
  });

  const totalDebit = movements.reduce((s, m) => s + m.debit, 0);
  const totalCredit = movements.reduce((s, m) => s + m.credit, 0);
  const closingBalance = openingBalance + totalDebit - totalCredit;

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Filters */}
      <div className="bg-surface-card border border-border rounded-2xl p-4 flex flex-wrap items-end gap-3 print:hidden">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-content-secondary">من</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)}
            className="px-3 py-2 bg-surface-muted border border-border rounded-xl text-xs" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-content-secondary">إلى</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)}
            className="px-3 py-2 bg-surface-muted border border-border rounded-xl text-xs" />
        </div>
        <button onClick={applyFilter}
          className="flex items-center gap-1.5 px-4 py-2 text-primary-on text-xs font-bold rounded-xl"
          style={{ backgroundColor: "var(--theme-primary)" }}>
          <Calendar className="w-3.5 h-3.5" /> تطبيق
        </button>
        <button onClick={() => window.print()}
          className="flex items-center gap-1.5 px-4 py-2 bg-surface-card border border-border text-xs font-bold rounded-xl">
          <Printer className="w-3.5 h-3.5" /> طباعة
        </button>
        <Link href={`/bank-accounts/${account.id}`}
          className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-content-secondary hover:bg-surface-muted rounded-xl">
          <ArrowRight className="w-3.5 h-3.5" /> العودة للحساب
        </Link>
      </div>

      {/* Statement */}
      <div className="bg-white text-black rounded-2xl border border-border p-8 print:border-0 print:shadow-none">
        <div className="text-center border-b-2 border-gray-300 pb-4 mb-6">
          <h2 className="text-xl font-bold">كشف حساب</h2>
          <p className="text-sm mt-1">{account.name}</p>
          {account.accountNumber && <p className="text-xs text-gray-600 mt-1 font-mono">{account.accountNumber}</p>}
          <p className="text-xs text-gray-600 mt-1">
            من {new Date(from).toLocaleDateString("ar-EG")} إلى {new Date(to).toLocaleDateString("ar-EG")}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 px-2 py-2 text-center w-[10%]">التاريخ</th>
                <th className="border border-gray-300 px-2 py-2 text-center w-[12%]">رقم القيد</th>
                <th className="border border-gray-300 px-2 py-2 text-right">الوصف</th>
                <th className="border border-gray-300 px-2 py-2 text-right w-[12%]">مدين</th>
                <th className="border border-gray-300 px-2 py-2 text-right w-[12%]">دائن</th>
                <th className="border border-gray-300 px-2 py-2 text-right w-[13%]">الرصيد</th>
              </tr>
            </thead>
            <tbody>
              {/* Opening Balance */}
              <tr className="bg-gray-50 font-semibold">
                <td colSpan={5} className="border border-gray-300 px-2 py-2 text-right">
                  رصيد افتتاحي
                </td>
                <td className="border border-gray-300 px-2 py-2 text-left font-mono" dir="ltr">
                  {fmt(openingBalance)}
                </td>
              </tr>

              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="border border-gray-300 px-2 py-6 text-center text-gray-500">
                    لا توجد حركات في هذه الفترة
                  </td>
                </tr>
              ) : (
                rows.map((m) => (
                  <tr key={m.id} className="hover:bg-gray-50">
                    <td className="border border-gray-300 px-2 py-1 text-center">
                      {new Date(m.date).toLocaleDateString("ar-EG")}
                    </td>
                    <td className="border border-gray-300 px-2 py-1 text-center font-mono">
                      <Link href={`/journal-entries/${m.entryId}`} className="text-blue-700 hover:underline">
                        {m.entryNumber}
                      </Link>
                    </td>
                    <td className="border border-gray-300 px-2 py-1">
                      {m.description}
                      {m.projectName && <span className="text-[10px] text-gray-500 mr-1">({m.projectName})</span>}
                    </td>
                    <td className="border border-gray-300 px-2 py-1 text-left font-mono text-rose-700" dir="ltr">
                      {m.debit > 0 ? fmt(m.debit) : "—"}
                    </td>
                    <td className="border border-gray-300 px-2 py-1 text-left font-mono text-emerald-700" dir="ltr">
                      {m.credit > 0 ? fmt(m.credit) : "—"}
                    </td>
                    <td className="border border-gray-300 px-2 py-1 text-left font-mono font-bold" dir="ltr">
                      {fmt(m.balance)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="bg-gray-200 font-bold">
                <td colSpan={3} className="border border-gray-300 px-2 py-2 text-center">
                  الإجماليات
                </td>
                <td className="border border-gray-300 px-2 py-2 text-left font-mono" dir="ltr">
                  {fmt(totalDebit)}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-left font-mono" dir="ltr">
                  {fmt(totalCredit)}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-left font-mono" dir="ltr">
                  {fmt(closingBalance)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-4 flex justify-between px-3 py-3 border-2 border-gray-600 bg-gray-100 font-bold text-sm">
          <span>الرصيد الختامي</span>
          <span dir="ltr">{fmt(closingBalance)} {account.currency}</span>
        </div>
      </div>
    </div>
  );
}