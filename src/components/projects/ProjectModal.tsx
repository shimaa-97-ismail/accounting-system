"use client";

import { useState, useEffect } from "react";
import { X, FolderKanban, CheckCircle2, Loader2, User, Briefcase } from "lucide-react";
import { ProjectData } from "@/types/project"; // تأكد من المسار الصحيح

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: ProjectData) => Promise<void>;
  editingProject?: any | null; // نستقبله كـ any لأنه قادم من الـ API
}

export function ProjectModal({ isOpen, onClose, onSave, editingProject }: ModalProps) {
  const [form, setForm] = useState<ProjectData>({
    name: "", code: "", category: "شراكة مجتمعية", status: "ACTIVE",
    description: "", managerId: "", accountantId: "", budget: 0,
    startDate: "", endDate: "", fiscalYear: "2024 / 2025",
    accountChartIds: [], attachments: []
  });
  
  const [users, setUsers] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // 1. جلب المستخدمين والحسابات بمجرد فتح النافذة
  useEffect(() => {
    if (isOpen && users.length === 0) {
      const fetchData = async () => {
        setIsLoadingData(true);
        try {
          const [usersRes, accRes] = await Promise.all([
            fetch("/api/users"), 
            fetch("/api/accounts")
          ]);
          if (usersRes.ok) setUsers(await usersRes.json());
          if (accRes.ok) {
            const accData = await accRes.json();
            setAccounts(accData.filter((a: any) => a.isLeaf)); // الحسابات التي تقبل القيد فقط
          }
        } finally {
          setIsLoadingData(false);
        }
      };
      fetchData();
    }
  }, [isOpen]);

  // 2. تعبئة النموذج عند التعديل
  useEffect(() => {
    if (editingProject && isOpen) {
      setForm({
        id: editingProject.id,
        name: editingProject.name || "",
        code: editingProject.code || "",
        category: editingProject.category || "شراكة مجتمعية",
        status: editingProject.status || "ACTIVE",
        description: editingProject.description || "",
        fiscalYear: editingProject.fiscalYear || "2024 / 2025",
        // نستخرج الـ ID سواء كان الكائن قادماً كـ managerId أو manager.id
        managerId: editingProject.managerId || editingProject.manager?.id || "",
        accountantId: editingProject.accountantId || editingProject.accountant?.id || "",
        budget: Number(editingProject.budget) || 0,
        startDate: editingProject.startDate ? editingProject.startDate.split("T")[0] : "",
        endDate: editingProject.endDate ? editingProject.endDate.split("T")[0] : "",
        accountChartIds: editingProject.accountCharts?.map((acc: any) => acc.id) || [],
        attachments: editingProject.attachments || []
      });
    } else if (isOpen) {
      setForm({
        name: "", code: "", category: "شراكة مجتمعية", status: "ACTIVE",
        description: "", managerId: "", accountantId: "", budget: 0,
        startDate: "", endDate: "", fiscalYear: "2024 / 2025",
        accountChartIds: [], attachments: []
      });
    }
    setErrorMsg("");
  }, [editingProject, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsSubmitting(true);

    try {
      await onSave(form);
    } catch (err: any) {
      setErrorMsg(err.message || "حدث خطأ");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      
      <div className="relative w-full h-[95vh] sm:h-auto sm:max-w-3xl bg-surface-card rounded-t-2xl sm:rounded-2xl shadow-2xl border border-border flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-border bg-surface-muted shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl text-primary-on flex items-center justify-center shadow-sm" style={{ backgroundColor: "var(--theme-primary)" }}>
              <FolderKanban className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-content">
                {editingProject ? "تعديل بيانات المشروع" : "إنشاء مشروع جديد"}
              </h2>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-content-muted hover:bg-surface-card rounded-xl"><X className="w-5 h-5" /></button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5 overflow-y-auto flex-1 text-xs">
          
          {/* القسم الأول: البيانات الأساسية */}
          <div>
            <h3 className="font-bold text-content border-b border-border pb-2 mb-3">البيانات الأساسية</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="font-semibold text-content-secondary">اسم المشروع *</label>
                <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2.5 bg-surface-muted border border-border rounded-xl focus:border-primary focus:outline-none" />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-content-secondary">كود المشروع *</label>
                <input type="text" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="w-full px-3 py-2.5 bg-surface-muted border border-border rounded-xl font-mono focus:border-primary focus:outline-none" />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-content-secondary">الميزانية (ج.م) *</label>
                <input type="number" required value={form.budget} onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })} className="w-full px-3 py-2.5 bg-surface-muted border border-border rounded-xl font-mono focus:border-primary focus:outline-none" />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-content-secondary">تصنيف المشروع</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2.5 bg-surface-muted border border-border rounded-xl focus:border-primary focus:outline-none">
                  <option>شراكة مجتمعية</option>
                  <option>أوقاف استثمارية</option>
                  <option>أموال مقيدة</option>
                  <option>إغاثة عاجلة</option>
                  <option>تعليم وتأهيل</option>
                  <option>تمكين وتأهيل مهني</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-content-secondary">السنة المالية</label>
                <input type="text" value={form.fiscalYear} onChange={(e) => setForm({ ...form, fiscalYear: e.target.value })} className="w-full px-3 py-2.5 bg-surface-muted border border-border rounded-xl font-mono focus:border-primary focus:outline-none" placeholder="مثال: 2024 / 2025" />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-content-secondary">حالة المشروع</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as any })} className="w-full px-3 py-2.5 bg-surface-muted border border-border rounded-xl focus:border-primary focus:outline-none">
                  <option value="ACTIVE">نشط</option>
                  <option value="ON_HOLD">متوقف</option>
                  <option value="COMPLETED">مكتمل</option>
                  <option value="CANCELLED">ملغى</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-content-secondary">تاريخ البدء</label>
                <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="w-full px-3 py-2.5 bg-surface-muted border border-border rounded-xl font-mono focus:border-primary focus:outline-none" />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-content-secondary">تاريخ الانتهاء</label>
                <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="w-full px-3 py-2.5 bg-surface-muted border border-border rounded-xl font-mono focus:border-primary focus:outline-none" />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="font-semibold text-content-secondary">وصف المشروع</label>
                <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2.5 bg-surface-muted border border-border rounded-xl focus:border-primary focus:outline-none resize-none" placeholder="نبذة عن أهداف المشروع..." />
              </div>
            </div>
          </div>

          {/* القسم الثاني: فريق العمل */}
          <div>
            <h3 className="font-bold text-content border-b border-border pb-2 mb-3">فريق العمل (من المستخدمين)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-semibold text-content-secondary flex items-center gap-1"><Briefcase className="w-3.5 h-3.5" /> مدير المشروع *</label>
                <select required value={form.managerId} onChange={(e) => setForm({ ...form, managerId: e.target.value })} className="w-full px-3 py-2.5 bg-surface-muted border border-border rounded-xl focus:border-primary focus:outline-none" disabled={isLoadingData}>
                  <option value="">{isLoadingData ? "جاري التحميل..." : "اختر المدير..."}</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-content-secondary flex items-center gap-1"><User className="w-3.5 h-3.5" /> محاسب المشروع *</label>
                <select required value={form.accountantId} onChange={(e) => setForm({ ...form, accountantId: e.target.value })} className="w-full px-3 py-2.5 bg-surface-muted border border-border rounded-xl focus:border-primary focus:outline-none" disabled={isLoadingData}>
                  <option value="">{isLoadingData ? "جاري التحميل..." : "اختر المحاسب..."}</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* القسم الثالث: الحسابات المربوطة */}
          <div>
            <h3 className="font-bold text-content border-b border-border pb-2 mb-3">بنود شجرة الحسابات المربوطة</h3>
            <div className="border border-border rounded-xl p-3 max-h-40 overflow-y-auto bg-surface-muted/50 space-y-1">
              {isLoadingData ? (
                <div className="text-center p-2"><Loader2 className="w-4 h-4 animate-spin mx-auto text-primary" /></div>
              ) : accounts.map(acc => (
                <label key={acc.id} className="flex items-center gap-2 p-1.5 hover:bg-surface-card rounded cursor-pointer transition">
                  <input 
                    type="checkbox" 
                    checked={form.accountChartIds.includes(acc.id)}
                    onChange={(e) => {
                      if (e.target.checked) setForm(prev => ({ ...prev, accountChartIds: [...prev.accountChartIds, acc.id] }));
                      else setForm(prev => ({ ...prev, accountChartIds: prev.accountChartIds.filter(id => id !== acc.id) }));
                    }}
                    className="w-4 h-4"
                  />
                  <span className="font-mono text-[10px] bg-surface-card px-1.5 py-0.5 border rounded">{acc.code}</span>
                  <span className="text-xs">{acc.name}</span>
                </label>
              ))}
            </div>
          </div>

          {errorMsg && <div className="p-3 bg-danger/10 text-danger rounded-lg">{errorMsg}</div>}

          <div className="pt-4 border-t border-border flex justify-end gap-2.5 pb-2">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl border border-border text-content-secondary hover:bg-surface-muted font-semibold">إلغاء</button>
            <button type="submit" disabled={isSubmitting} className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-primary-on font-bold disabled:opacity-50" style={{ backgroundColor: "var(--theme-primary)" }}>
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>{isSubmitting ? "جارٍ الحفظ..." : "حفظ المشروع"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}