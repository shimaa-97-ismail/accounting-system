"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  Check, ChevronLeft, ChevronRight, UploadCloud, Trash2, 
  CheckCircle2, ArrowRight, ArrowLeft, Loader2, User, Briefcase 
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { cn } from "@/lib/utils";

export default function NewProjectWizard() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // جلب البيانات للقوائم المنسدلة
  const [users, setUsers] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // حالة النموذج
  const [formData, setFormData] = useState({
    code: "", name: "", category: "إسكان وترميم", description: "",  fiscalYear: "",
    managerId: "", accountantId: "", startDate: "", endDate: "",
    budget: 0, status: "ACTIVE", accountChartIds: [] as string[],
    attachments: [] as { url: string; name: string }[]
  });

  // جلب المستخدمين والحسابات عند تحميل الصفحة
  useEffect(() => {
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
          // نجلب فقط الحسابات التي تقبل القيد (isLeaf = true)
          setAccounts(accData.filter((a: any) => a.isLeaf));
        }
      } finally {
        setIsLoadingData(false);
      }
    };
    fetchData();
  }, []);

  const handleNext = () => {
    setErrorMsg("");
console.log(formData)
    // التحقق من الخطوة الأولى
if (currentStep === 1) {
  if (!formData.name || !formData.code  || !formData.managerId || !formData.accountantId || !formData.category  || !formData.fiscalYear) {
    setErrorMsg("الرجاء إكمال جميع الحقول الإلزامية (الكود، الاسم،  التصنيف، الطبيعة، السنة المالية، المدير، المحاسب).");
    return;
  }
  
  // تحقق بسيط من شكل السنة المالية (أرقام فقط أو أرقام/أرقام)
  if (!/^\d{4}(\s*\/\s*\d{4})?$/.test(formData.fiscalYear)) {
    setErrorMsg("الرجاء كتابة السنة المالية بشكل صحيح (مثال: 2024 / 2025)");
    return;
  }
}

    // التحقق من الخطوة الثانية
    if (currentStep === 2) {
      if (formData.accountChartIds.length === 0) {
        setErrorMsg("الرجاء اختيار بند واحد على الأقل من شجرة الحسابات.");
        return;
      }
    }

    setCurrentStep(prev => Math.min(prev + 1, 3));
  };

  const handlePrev = () => {
    setErrorMsg("");
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  // رفع الملفات
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const data = new FormData();
    data.append("file", file);
    
    try {
      const res = await fetch("/api/upload", { method: "POST", body: data });
      if (res.ok) {
        const fileData = await res.json();
        setFormData(prev => ({ ...prev, attachments: [...prev.attachments, fileData] }));
      }
    } catch (error) {
      alert("فشل رفع الملف");
    }
  };

  // حفظ المشروع
  const handleSubmit = async () => {
    setIsSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }

      router.push("/projects");
      router.refresh();
    } catch (error: any) {
      setErrorMsg(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AppLayout title="إنشاء مشروع جديد">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Stepper (شريط الخطوات) */}
        <div className="bg-surface-card p-4 rounded-xl border border-border shadow-sm flex items-center justify-between">
          {[1, 2, 3].map((step) => (
            <div key={step} className="flex items-center gap-2 flex-1">
              <div className={cn("w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors",
                currentStep > step ? "bg-green-500 text-white" : 
                currentStep === step ? "bg-primary text-primary-on" : 
                "bg-surface-muted text-content-muted")}>
                {currentStep > step ? <Check className="w-4 h-4" /> : step}
              </div>
              <span className={cn("text-xs hidden sm:block", currentStep >= step ? "font-bold text-content" : "text-content-muted")}>
                {step === 1 ? "البيانات الأساسية" : step === 2 ? "بنود الحسابات" : "المراجعة والاعتماد"}
              </span>
              {step < 3 && <div className={cn("h-0.5 flex-1 mx-2", currentStep > step ? "bg-green-500" : "bg-border")} />}
            </div>
          ))}
        </div>

        {/* محتوى الخطوات */}
        <div className="bg-surface-card p-5 rounded-xl border border-border shadow-sm min-h-[400px]">
          
          {/* ================= الخطوة 1 ================= */}
          {currentStep === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in">
              {/* الملفات */}
              <div className="md:col-span-1 space-y-4 border-l border-border pl-0 md:pl-6">
                <h3 className="font-bold text-sm text-content">الوثائق والمرفقات</h3>
                <div className="border-2 border-dashed border-border rounded-xl p-4 text-center hover:bg-surface-muted transition cursor-pointer">
                  <UploadCloud className="w-8 h-8 text-primary mx-auto mb-2" />
                  <p className="text-xs font-bold mb-2">اسحب الملفات هنا أو تصفح</p>
                  <input type="file" onChange={handleFileUpload} className="text-[10px] w-full" />
                </div>
                {formData.attachments.map((f, i) => (
                  <div key={i} className="flex items-center justify-between p-2 bg-surface-muted border border-border rounded text-xs">
                    <span className="truncate flex-1">{f.name}</span>
                    <button onClick={() => setFormData(prev => ({ ...prev, attachments: prev.attachments.filter((_, idx) => idx !== i) }))} className="text-danger p-1">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* الحقول */}
            <div className="md:col-span-2 space-y-4">
  <h3 className="font-bold text-sm text-content">بيانات المشروع الأساسية</h3>
  
  {/* الكود والميزانية */}
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <div>
      <label className="block text-xs font-bold mb-1">كود المشروع *</label>
      <input 
        value={formData.code} 
        onChange={e => setFormData({...formData, code: e.target.value})} 
        placeholder="PRJ-001"
        className="w-full p-2.5 bg-surface-muted border border-border rounded-lg text-xs font-mono focus:outline-none focus:border-primary" 
      />
    </div>
    <div>
      <label className="block text-xs font-bold mb-1">الميزانية (ج.م) </label>
      <input 
        type="number" 
        value={formData.budget} 
        onChange={e => setFormData({...formData, budget: Number(e.target.value)})} 
        className="w-full p-2.5 bg-surface-muted border border-border rounded-lg text-xs font-mono focus:outline-none focus:border-primary" 
      />
    </div>
  </div>

  {/* اسم المشروع */}
  <div>
    <label className="block text-xs font-bold mb-1">اسم المشروع *</label>
    <input 
      value={formData.name} 
      onChange={e => setFormData({...formData, name: e.target.value})} 
      placeholder="مثال: مشروع ترميم منازل الأسر"
      className="w-full p-2.5 bg-surface-muted border border-border rounded-lg text-xs focus:outline-none focus:border-primary" 
    />
  </div>

  {/* الحقول الجديدة: التصنيف وطبيعة المشروع والسنة المالية */}
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
    <div>
      <label className="block text-xs font-bold mb-1">تصنيف و المشروع *</label>
      <select 
        value={formData.category} 
        onChange={e => setFormData({...formData, category: e.target.value})} 
        className="w-full p-2.5 bg-surface-muted border border-border rounded-lg text-xs focus:outline-none focus:border-primary"
      >
        <option value="إسكان وترميم">إسكان وترميم</option>
        <option value="كفالة أيتام">كفالة أيتام</option>
        <option value="إغاثة عاجلة">إغاثة عاجلة</option>
        <option value="أوقاف واستثمار">أوقاف واستثمار</option>
        <option value="تعليم وتأهيل">تعليم وتأهيل</option>
      </select>
    </div>
    
   

   <div>
  <label className="block text-xs font-bold mb-1">السنة المالية *</label>
  <input 
    type="text"
    value={formData.fiscalYear} 
    onChange={e => setFormData({...formData, fiscalYear: e.target.value})} 
    placeholder="مثال: 2024 / 2025"
    className="w-full p-2.5 bg-surface-muted border border-border rounded-lg text-xs font-mono focus:outline-none focus:border-primary" 
  />
</div>
  </div>

  {/* نبذة عن المشروع */}
  <div>
    <label className="block text-xs font-bold mb-1">نبذة عن المشروع (وصف)</label>
    <textarea 
      value={formData.description} 
      onChange={e => setFormData({...formData, description: e.target.value})} 
      placeholder="اكتب وصفاً مختصراً لأهداف المشروع والفئات المستهدفة..."
      rows={3}
      className="w-full p-2.5 bg-surface-muted border border-border rounded-lg text-xs focus:outline-none focus:border-primary resize-none" 
    />
  </div>

  {/* التواريخ */}
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <div>
      <label className="block text-xs font-bold mb-1">تاريخ البدء</label>
      <input 
        type="date" 
        value={formData.startDate} 
        onChange={e => setFormData({...formData, startDate: e.target.value})} 
        className="w-full p-2.5 bg-surface-muted border border-border rounded-lg text-xs font-mono focus:outline-none focus:border-primary" 
      />
    </div>
    <div>
      <label className="block text-xs font-bold mb-1">تاريخ الانتهاء</label>
      <input 
        type="date" 
        value={formData.endDate} 
        onChange={e => setFormData({...formData, endDate: e.target.value})} 
        className="w-full p-2.5 bg-surface-muted border border-border rounded-lg text-xs font-mono focus:outline-none focus:border-primary" 
      />
    </div>
  </div>

                {/* القوائم المنسدلة للمستخدمين */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1 flex items-center gap-1">
                      <Briefcase className="w-3.5 h-3.5 text-primary" /> مدير المشروع *
                    </label>
                    <select 
                      value={formData.managerId} 
                      onChange={e => setFormData({...formData, managerId: e.target.value})} 
                      className="w-full p-2.5 bg-surface-muted border border-border rounded-lg text-xs focus:outline-none focus:border-primary"
                      disabled={isLoadingData}
                    >
                      <option value="">{isLoadingData ? "جاري التحميل..." : "اختر المدير..."}</option>
                      {users.map(u => <option key={u.id} value={u.id}>{u.name} - ({u.role})</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1 flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-primary" /> محاسب المشروع *
                    </label>
                    <select 
                      value={formData.accountantId} 
                      onChange={e => setFormData({...formData, accountantId: e.target.value})} 
                      className="w-full p-2.5 bg-surface-muted border border-border rounded-lg text-xs focus:outline-none focus:border-primary"
                      disabled={isLoadingData}
                    >
                      <option value="">{isLoadingData ? "جاري التحميل..." : "اختر المحاسب..."}</option>
                      {users.map(u => <option key={u.id} value={u.id}>{u.name} - ({u.role})</option>)}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= الخطوة 2 ================= */}
          {currentStep === 2 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in">
              <div className="md:col-span-2 space-y-4">
                <h3 className="font-bold text-sm text-content">بنود شجرة الحسابات المخصصة</h3>
                <div className="max-h-72 overflow-y-auto border border-border rounded-lg p-2 space-y-1 bg-surface-muted/50">
                  {isLoadingData ? (
                    <div className="p-4 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-primary" /></div>
                  ) : accounts.map(acc => (
                    <label key={acc.id} className="flex items-center gap-2 p-2 hover:bg-surface-card rounded cursor-pointer transition">
                      <input 
                        type="checkbox" 
                        checked={formData.accountChartIds.includes(acc.id)} 
                        onChange={(e) => {
                          if (e.target.checked) setFormData(prev => ({...prev, accountChartIds: [...prev.accountChartIds, acc.id]}));
                          else setFormData(prev => ({...prev, accountChartIds: prev.accountChartIds.filter(id => id !== acc.id)}));
                        }} 
                        className="w-4 h-4"
                      />
                      <span className="font-mono text-[10px] bg-surface-card px-1.5 py-0.5 border rounded">{acc.code}</span>
                      <span className="text-xs">{acc.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="md:col-span-1 bg-surface-muted p-5 rounded-xl border border-border space-y-3 text-center flex flex-col justify-center items-center">
                <h3 className="font-bold text-sm text-content">ملخص التخصيص</h3>
                <div className="text-4xl font-black text-primary">{formData.accountChartIds.length}</div>
                <p className="text-xs text-content-secondary">بند محاسبي مختار</p>
              </div>
            </div>
          )}

          {/* ================= الخطوة 3 ================= */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-in fade-in">
              <h3 className="font-bold text-base text-content text-center border-b pb-3">مراجعة بيانات المشروع</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-surface-muted rounded-lg border border-border"><span className="text-content-muted block mb-1">اسم المشروع</span><strong className="text-sm">{formData.name}</strong></div>
                <div className="p-3 bg-surface-muted rounded-lg border border-border"><span className="text-content-muted block mb-1">كود المشروع</span><strong className="font-mono">{formData.code}</strong></div>
                <div className="p-3 bg-surface-muted rounded-lg border border-border"><span className="text-content-muted block mb-1">الميزانية</span><strong className="font-mono">{formData.budget.toLocaleString()} ج.م</strong></div>
                <div className="p-3 bg-surface-muted rounded-lg border border-border"><span className="text-content-muted block mb-1">الحسابات المربوطة</span><strong className="text-primary">{formData.accountChartIds.length} بند</strong></div>
                <div className="p-3 bg-surface-muted rounded-lg border border-border"><span className="text-content-muted block mb-1">مدير المشروع</span><strong>{users.find(u => u.id === formData.managerId)?.name || "—"}</strong></div>
                <div className="p-3 bg-surface-muted rounded-lg border border-border"><span className="text-content-muted block mb-1">محاسب المشروع</span><strong>{users.find(u => u.id === formData.accountantId)?.name || "—"}</strong></div>
              </div>
              <div className="p-4 bg-green-50 text-green-700 rounded-xl border border-green-200 text-center text-xs font-bold flex items-center justify-center gap-2">
                <CheckCircle2 className="w-5 h-5" /> جميع البيانات جاهزة للاعتماد النهائي
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions (أزرار التنقل) */}
        <div className="pt-2">
          {errorMsg && (
            <div className="mb-4 p-3 bg-danger/10 border border-danger/20 text-danger rounded-lg text-xs font-semibold text-center">
              {errorMsg}
            </div>
          )}
          
          <div className="flex justify-between items-center border-t border-border pt-4">
            <button 
              onClick={handlePrev} 
              disabled={currentStep === 1} 
              className="flex items-center gap-2 px-5 py-2.5 border border-border rounded-xl disabled:opacity-50 text-xs font-semibold hover:bg-surface-muted transition"
            >
              <ArrowRight className="w-4 h-4" /> السابق
            </button>
            
            {currentStep < 3 ? (
              <button 
                onClick={handleNext} 
                className="flex items-center gap-2 px-8 py-2.5 text-white rounded-xl text-xs font-bold shadow-sm hover:opacity-90 transition" 
                style={{ backgroundColor: "var(--theme-primary)" }}
              >
                التالي <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <button 
                onClick={handleSubmit} 
                disabled={isSaving} 
                className="flex items-center gap-2 px-8 py-2.5 text-white rounded-xl text-xs font-bold shadow-sm hover:opacity-90 transition disabled:opacity-50" 
                style={{ backgroundColor: "var(--theme-primary)" }}
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                {isSaving ? "جاري الاعتماد..." : "اعتماد المشروع"}
              </button>
            )}
          </div>
        </div>

      </div>
    </AppLayout>
  );
}