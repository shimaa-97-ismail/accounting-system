"use client";

import { X, FileText, Printer, CheckCircle2, Search } from "lucide-react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  accountName: string;
  iban: string;
}

const mockTransactions = [
  { id: 1, date: "2026-10-20", desc: "إيداع تبرعات حملة كفالة الأيتام", ref: "JE-102", debit: "150,000.00", credit: "0.00" },
  { id: 2, date: "2026-10-18", desc: "تحويل موردين - مشروع بناء مسجد", ref: "JE-101", debit: "0.00", credit: "45,000.00" },
  { id: 3, date: "2026-10-15", desc: "تحصيل عوائد استثمارية", ref: "JE-098", debit: "12,500.00", credit: "0.00" },
];

export function AccountStatementModal({ isOpen, onClose, accountName, iban }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full h-[90vh] sm:h-auto sm:max-w-4xl bg-surface-card rounded-t-2xl sm:rounded-2xl shadow-2xl border border-border flex flex-col my-0 sm:my-8">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-border bg-surface-muted shrink-0">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl text-primary-on flex items-center justify-center shrink-0"
              style={{ backgroundColor: "var(--theme-primary)" }}
            >
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-content">
                كشف حساب تفصيلي
              </h2>
              <p className="text-[10px] sm:text-xs text-content-secondary mt-0.5 font-mono">
                {accountName} | {iban}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-content-muted hover:text-content hover:bg-surface-card rounded-xl transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 flex-1 overflow-y-auto space-y-4">
          {/* Filters (Mock) */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute top-2.5 right-2.5 text-content-muted" />
              <input
                type="text"
                placeholder="بحث في الحركات..."
                className="w-full pr-8 pl-3 py-2 bg-surface-muted border border-border rounded-lg text-xs text-content focus:outline-none focus:border-primary"
              />
            </div>
            <input type="date" className="px-3 py-2 bg-surface-muted border border-border rounded-lg text-xs text-content" />
            <input type="date" className="px-3 py-2 bg-surface-muted border border-border rounded-lg text-xs text-content" />
          </div>

          {/* Table */}
          <div className="border border-border rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs min-w-[600px]">
                <thead className="bg-surface-muted text-content-secondary font-semibold border-b border-border">
                  <tr>
                    <th className="py-3 px-4">التاريخ</th>
                    <th className="py-3 px-4">البيان / الوصف</th>
                    <th className="py-3 px-4">رقم القيد</th>
                    <th className="py-3 px-4">مدين (له)</th>
                    <th className="py-3 px-4">دائن (عليه)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {mockTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-surface-muted/50">
                      <td className="py-3 px-4 text-content font-mono">{tx.date}</td>
                      <td className="py-3 px-4 font-medium text-content">{tx.desc}</td>
                      <td className="py-3 px-4 text-content-muted font-mono">{tx.ref}</td>
                      <td className="py-3 px-4 font-mono text-green-600">{tx.debit}</td>
                      <td className="py-3 px-4 font-mono text-red-600">{tx.credit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-surface-muted flex items-center justify-between">
          <div className="text-xs text-content-secondary">
            الرصيد الختامي: <strong className="font-mono text-content text-sm ml-1">6,354,584.00 ج.م</strong>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 text-primary-on text-xs font-bold rounded-lg shadow-sm hover:opacity-90 transition" style={{ backgroundColor: "var(--theme-primary)" }}>
            <Printer className="w-4 h-4" />
            <span>طباعة PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}