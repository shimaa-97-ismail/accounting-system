"use client";

import { useState, useEffect } from "react";
import { X, UserPlus, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type UserData = {
  id?: string;
  name: string;
  email: string;
  password?: string;
  role: string;
  jobTitle: string;
  phone: string;
  isActive?: boolean;
};

type AddUserModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: UserData) => Promise<void>;
  editingUser?: UserData | null;
};

export function AddUserModal({ isOpen, onClose, onSave, editingUser }: AddUserModalProps) {
  const [form, setForm] = useState<UserData>({
    name: "",
    email: "",
    password: "",
    role: "ACCOUNTANT",
    jobTitle: "",
    phone: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // تحديث البيانات إذا كنا في وضع التعديل
  useEffect(() => {
    if (editingUser) {
      setForm({
        id: editingUser.id,
        name: editingUser.name,
        email: editingUser.email,
        password: "", // لا نعرض كلمة المرور القديمة
        role: editingUser.role,
        jobTitle: editingUser.jobTitle || "",
        phone: editingUser.phone || "",
        isActive: editingUser.isActive,
      });
    } else {
      setForm({ name: "", email: "", password: "", role: "ACCOUNTANT", jobTitle: "", phone: "" });
    }
    setError("");
  }, [editingUser, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      // إذا لم نكتب كلمة مرور جديدة في التعديل، نحذفها من الحمولة
      const payload = { ...form };
      if (editingUser && !payload.password) {
        delete payload.password;
      }

      await onSave(payload);
    } catch (err: any) {
      setError(err.message || "حدث خطأ أثناء الحفظ");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full h-[90vh] sm:h-auto sm:max-w-2xl bg-surface-card rounded-t-2xl sm:rounded-2xl shadow-2xl border border-border overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-border bg-surface-muted">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl text-primary-on flex items-center justify-center"
              style={{ backgroundColor: "var(--theme-primary)" }}
            >
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-content">
                {editingUser ? "تعديل بيانات المستخدم" : "إضافة مستخدم جديد"}
              </h2>
              <p className="text-xs text-content-muted">تعيين الصلاحيات المحاسبية</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-content-muted hover:bg-surface-card rounded-xl">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="font-semibold text-content-secondary">الاسم الكامل *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl focus:border-primary focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-content-secondary">البريد الإلكتروني *</label>
              <input
                type="email"
                required
                dir="ltr"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl focus:border-primary focus:outline-none text-left"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-content-secondary">
                {editingUser ? "كلمة مرور جديدة (اختياري)" : "كلمة المرور *"}
              </label>
              <input
                type="password"
                required={!editingUser}
                dir="ltr"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl focus:border-primary focus:outline-none text-left"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-content-secondary">الدور *</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl focus:border-primary focus:outline-none"
              >
                <option value="ACCOUNTANT">محاسب</option>
                <option value="FINANCIAL_MANAGER">مدير مالي</option>
                <option value="AUDITOR">مراجع</option>
                <option value="PROJECT_MANAGER">مدير مشروع</option>
                <option value="ADMIN">مدير نظام (Admin)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-content-secondary">المسمى الوظيفي</label>
              <input
                type="text"
                value={form.jobTitle}
                onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl focus:border-primary focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="font-semibold text-content-secondary">رقم الهاتف</label>
              <input
                type="text"
                dir="ltr"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl focus:border-primary focus:outline-none text-left"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-danger/10 border border-danger/20 text-danger text-xs">
              {error}
            </div>
          )}

          <div className="pt-4 border-t border-border flex items-center justify-end gap-2.5">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-border text-content-secondary hover:bg-surface-muted">
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 rounded-xl text-primary-on font-bold disabled:opacity-50"
              style={{ backgroundColor: "var(--theme-primary)" }}
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>{isSubmitting ? "جارٍ الحفظ..." : "حفظ"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}