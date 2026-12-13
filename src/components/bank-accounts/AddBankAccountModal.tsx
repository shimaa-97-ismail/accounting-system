"use client";

import { useState } from "react";
import {
  X,
  Landmark,
  Layers,
  CheckCircle2,
  Copy,
  ShieldCheck,
  CreditCard,
  Info,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type BankAccountData = {
  id?: string;
  bankName: string;
  branch: string;
  accountType: string;
  accountName: string;
  glCode: string;
  iban: string;
  accountNumber: string;
  currency: string;
  openingBalance: string;
  isActive: boolean;
};

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: BankAccountData) => void;
  editingAccount?: BankAccountData | null;
}

export function AddBankAccountModal({
  isOpen,
  onClose,
  onSave,
  editingAccount,
}: ModalProps) {
  const [form, setForm] = useState<BankAccountData>(
    editingAccount || {
      bankName: "البنك الأهلي المصري (NBE)",
      branch: "",
      accountType: "current",
      accountName: "",
      glCode: "110106",
      iban: "EG",
      accountNumber: "",
      currency: "EGP",
      openingBalance: "0.00",
      isActive: true,
    }
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ibanError, setIbanError] = useState("");

  if (!isOpen) return null;

  const handleIbanChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!raw.startsWith("EG")) raw = "EG" + raw.replace(/^EG*/, "");

    // Group into 4s
    const formatted = raw.match(/.{1,4}/g)?.join(" ") || raw;
    setForm({ ...form, iban: formatted });

    if (raw.length > 2 && raw.length !== 29) {
      setIbanError("يجب أن يتكون الآيبان المصري من 29 خانة");
    } else {
      setIbanError("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.accountName || !form.branch || !form.accountNumber) return;

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      onSave(form);
      onClose();
    }, 600);
  };

  const accountTypes = [
    { id: "current", label: "جاري تشغيلي" },
    { id: "endowment", label: "أوقاف واستثمار" },
    { id: "restricted", label: "مشاريع مقيدة" },
    { id: "deposit", label: "وديعة استثمارية" },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full h-[95vh] sm:h-auto sm:max-w-2xl bg-surface-card rounded-t-2xl sm:rounded-2xl shadow-2xl border border-border overflow-hidden flex flex-col my-0 sm:my-8">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-border bg-surface-muted shrink-0">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl text-primary-on flex items-center justify-center shadow-sm shrink-0"
              style={{ backgroundColor: "var(--theme-primary)" }}
            >
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-content">
                {editingAccount
                  ? "تعديل بيانات الحساب البنكي"
                  : "إضافة حساب بنكي جديد"}
              </h2>
              <p className="text-[10px] sm:text-xs text-content-muted mt-0.5 hidden sm:block">
                ربط الحساب المصرفي بالدليل المحاسبي المركزي
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-content-muted hover:text-content hover:bg-surface-card rounded-xl transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-6 space-y-5 sm:space-y-6 overflow-y-auto flex-1 text-xs sm:text-sm"
        >
          {/* Section 1 */}
          <div>
            <h3 className="text-[11px] sm:text-xs font-bold text-content uppercase tracking-wider mb-3 flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: "var(--theme-primary)" }}
              />
              المؤسسة المصرفية ونوع الحساب
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1.5">
                <label className="font-semibold text-content-secondary">
                  البنك المعتمد *
                </label>
                <select
                  value={form.bankName}
                  onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl text-content font-medium focus:bg-surface-card focus:outline-none focus:border-primary transition"
                >
                  <option>البنك الأهلي المصري (NBE)</option>
                  <option>بنك مصر (BM)</option>
                  <option>مصرف أبوظبي الإسلامي (ADIB)</option>
                  <option>البنك التجاري الدولي (CIB)</option>
                  <option>بنك القاهرة (BDC)</option>
                  <option>الخزينة الرئيسية المركزية</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-content-secondary">
                  الفرع *
                </label>
                <input
                  type="text"
                  required
                  placeholder="مثال: فرع التجمع الخامس"
                  value={form.branch}
                  onChange={(e) => setForm({ ...form, branch: e.target.value })}
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl text-content focus:bg-surface-card focus:outline-none focus:border-primary transition"
                />
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <label className="font-semibold text-content-secondary block">
                  تصنيف الحساب
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {accountTypes.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setForm({ ...form, accountType: t.id })}
                      className={cn(
                        "py-2 px-2 rounded-lg border text-[10px] sm:text-xs font-semibold text-center transition",
                        form.accountType === t.id
                          ? "border-primary bg-primary-container text-primary"
                          : "border-border bg-surface-card text-content-secondary hover:border-border-strong"
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Section 2 */}
          <div className="pt-4 border-t border-border">
            <h3 className="text-[11px] sm:text-xs font-bold text-content uppercase tracking-wider mb-3 flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: "var(--theme-primary)" }}
              />
              المسمى المحاسبي
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="font-semibold text-content-secondary">
                  اسم الحساب بالمنظومة *
                </label>
                <input
                  type="text"
                  required
                  placeholder="مثال: حساب التبرعات العامة - البنك الأهلي"
                  value={form.accountName}
                  onChange={(e) => setForm({ ...form, accountName: e.target.value })}
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl text-content focus:bg-surface-card focus:outline-none focus:border-primary transition"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-content-secondary">
                  الحساب الأب
                </label>
                <input
                  type="text"
                  readOnly
                  value="1101 - النقدية وما في حكمها"
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl text-content-muted cursor-not-allowed"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-content-secondary">
                  كود الحساب (تلقائي)
                </label>
                <input
                  type="text"
                  readOnly
                  value={form.glCode}
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono font-bold cursor-not-allowed"
                  style={{ color: "var(--theme-primary)" }}
                />
              </div>
            </div>
          </div>

          {/* Section 3 */}
          <div className="pt-4 border-t border-border">
            <h3 className="text-[11px] sm:text-xs font-bold text-content uppercase tracking-wider mb-3 flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: "var(--theme-primary)" }}
              />
              البيانات المصرفية والعملة
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="font-semibold text-content-secondary">
                  الآيبان (IBAN) *
                </label>
                <input
                  type="text"
                  required
                  maxLength={35}
                  placeholder="EG44 0001 0000 6810 1199 2010"
                  value={form.iban}
                  onChange={handleIbanChange}
                  dir="ltr"
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono text-left text-content focus:bg-surface-card focus:outline-none focus:border-primary transition"
                />
                {ibanError && (
                  <p className="text-[10px] text-amber-600 flex items-center gap-1">
                    <Info className="w-3 h-3" /> {ibanError}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-content-secondary">
                  رقم الحساب *
                </label>
                <input
                  type="text"
                  required
                  placeholder="201000068101199"
                  value={form.accountNumber}
                  onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                  dir="ltr"
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono text-left text-content focus:bg-surface-card focus:outline-none focus:border-primary transition"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-content-secondary">
                  العملة *
                </label>
                <select
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl text-content font-bold focus:bg-surface-card focus:outline-none focus:border-primary transition"
                >
                  <option value="EGP">الجنيه المصري (EGP)</option>
                  <option value="USD">الدولار الأمريكي (USD)</option>
                  <option value="EUR">اليورو (EUR)</option>
                </select>
              </div>
              {!editingAccount && (
                <div className="space-y-1.5">
                  <label className="font-semibold text-content-secondary">
                    الرصيد الافتتاحي
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.openingBalance}
                    onChange={(e) => setForm({ ...form, openingBalance: e.target.value })}
                    dir="ltr"
                    className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono text-left text-content focus:bg-surface-card focus:outline-none focus:border-primary transition"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-border flex items-center justify-end gap-2.5 pb-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border text-content-secondary hover:bg-surface-muted transition font-semibold"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 rounded-xl text-primary-on font-bold shadow-sm transition hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: "var(--theme-primary)" }}
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>
                {isSubmitting ? "جارٍ الحفظ..." : "حفظ واعتماد"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}