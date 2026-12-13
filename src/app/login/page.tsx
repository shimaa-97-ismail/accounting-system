"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowLeft,
  Calendar,
  Loader2,
} from "lucide-react";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // استدعاء NextAuth
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false, // نمنع NextAuth من عمل Redirect تلقائي لكي نتعامل مع الخطأ
      });

      if (result?.error) {
        setError("البريد الإلكتروني أو كلمة المرور غير صحيحة");
      } else {
        // نجح الدخول: نوجهه للوحة التحكم
        router.push(callbackUrl);
        router.refresh(); // لتحديث الجلسة في التطبيق
      }
    } catch (err) {
      setError("حدث خطأ في الاتصال بالسيرفر");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen w-full flex bg-surface font-sans text-content antialiased"
    >
      {/* ==================== العمود الأيمن (Form) ==================== */}
      <div className="w-full lg:w-7/12 flex flex-col justify-between p-6 sm:p-12 lg:p-16 bg-surface-card">
        {/* Header */}
        <div className="flex items-center justify-between w-full max-w-md mx-auto">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center font-black shadow-sm"
              style={{
                backgroundColor: "var(--theme-primary)",
                color: "var(--theme-secondary)",
              }}
            >
              ر
            </div>
            <div className="text-left rtl:text-right">
              <span
                className="block font-black text-lg leading-tight"
                style={{ color: "var(--theme-primary)" }}
              >
                رِكاز المحاسبي
              </span>
              <span className="block text-xs text-content-secondary">
                نظام محاسبي متكامل
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div
              className="flex items-center gap-1.5 text-xs px-3 py-1 rounded-full font-semibold"
              style={{
                backgroundColor: "var(--theme-primary-container)",
                color: "var(--theme-primary)",
                border: "1px solid var(--theme-border)",
              }}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>السنة المالية: 2024 / 2025</span>
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="w-full max-w-md mx-auto my-auto py-8">
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-content tracking-tight">
              تسجيل الدخول للنظام
            </h1>
            <p className="text-sm text-content-secondary mt-2">
              أدخل بيانات الاعتماد الممنوحة لك للوصول إلى الحسابات والدفاتر
              المركزية
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-content-secondary mb-1.5">
                البريد الإلكتروني
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 pr-11 bg-surface-muted border border-border rounded-xl text-sm text-content placeholder:text-content-muted focus:outline-none focus:ring-2 transition-all"
                  placeholder="admin@rekaz.com"
                  dir="ltr"
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-content-muted">
                  <Mail className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-content-secondary">
                  كلمة المرور
                </label>
                <a
                  href="#forgot"
                  className="text-xs font-medium hover:underline"
                  style={{ color: "var(--theme-primary)" }}
                >
                  نسيت كلمة المرور؟
                </a>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 pr-11 pl-11 bg-surface-muted border border-border rounded-xl text-sm text-content placeholder:text-content-muted focus:outline-none focus:ring-2 transition-all"
                  placeholder="••••••••"
                  dir="ltr"
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-content-muted">
                  <Lock className="w-4 h-4" />
                </div>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 left-0 pl-3 flex items-center text-content-muted hover:text-content focus:outline-none"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="p-3 rounded-lg bg-danger/10 border border-danger/20 text-danger text-xs font-semibold text-center">
                {error}
              </div>
            )}

            {/* Remember Me */}
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-border cursor-pointer"
                style={{ accentColor: "var(--theme-primary)" }}
              />
              <span className="text-xs font-medium text-content-secondary">
                تذكر تسجيل الدخول على هذا الجهاز الموثوق
              </span>
            </label>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 font-bold rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 text-sm text-white disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ backgroundColor: "var(--theme-primary)" }}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جاري التحقق...</span>
                </>
              ) : (
                <>
                  <span>تسجيل الدخول إلى النظام المحاسبي</span>
                  <ArrowLeft className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* بيانات الدخول للتجربة */}
          <div className="mt-6 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 text-center">
            <strong>للتجربة:</strong> admin@rekaz.com | Admin@123456
          </div>

          {/* Theme Switcher */}
          <div className="mt-6 pt-5 border-t border-border">
            <p className="text-[11px] text-content-muted text-center mb-3">
              تخصيص ألوان النظام
            </p>
            <div className="flex justify-center">
              <ThemeSwitcher variant="compact" />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="w-full max-w-md mx-auto text-center border-t border-border pt-6">
          <p className="text-xs text-content-muted">
            رِكاز المحاسبي © {new Date().getFullYear()} | جميع الحقوق محفوظة
          </p>
        </div>
      </div>

      {/* ==================== العمود الأيسر (Branding) ==================== */}
      <div
        className="hidden lg:flex lg:w-5/12 text-white p-12 flex-col justify-between relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, var(--theme-primary), var(--theme-primary-hover), #082f1d)`,
        }}
      >
        {/* ... (باقي كود الـ Branding كما هو بدون تغيير) ... */}
         <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(#ffffff 1px, transparent 1px)",
            backgroundSize: "16px 16px",
          }}
        />

        <div className="relative z-10">
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.15)",
              border: "1px solid rgba(255, 255, 255, 0.25)",
              color: "#ffffff",
            }}
          >
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            منظومة الحوكمة والامتثال المحاسبي
          </div>

          <h2 className="text-3xl xl:text-4xl font-extrabold leading-snug mt-6">
            إدارة مالية دقيقة وموثقة لأموال المشاريع التنموية
          </h2>

          <p className="mt-4 text-sm leading-relaxed max-w-md opacity-85">
            نظام محاسبي سحابي متكامل يربط شجرة الحسابات المركزية للمؤسسه بميزانيات المشروعات
          </p>
        </div>

        <div className="relative z-10 my-8">
          <div
            className="rounded-2xl p-4 shadow-2xl overflow-hidden"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.1)",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(255, 255, 255, 0.2)",
            }}
          >
            <div
              className="h-48 w-full rounded-xl flex flex-col justify-center items-center p-4 text-center"
              style={{
                backgroundColor: "rgba(0, 0, 0, 0.3)",
                border: "1px solid rgba(255, 255, 255, 0.15)",
              }}
            >
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center mb-3"
                style={{ backgroundColor: "rgba(255, 255, 255, 0.2)" }}
              >
                <ShieldCheck className="w-6 h-6 text-white" />
              </div>
              <span className="text-sm font-semibold text-white">
                دفاتر وسجلات القيود اليومية المعتمدة
              </span>
              <span className="text-xs mt-1 opacity-80">
                مطابقة لحظية للقيد المزدوج (فارق 0.00 ج.م)
              </span>
            </div>
          </div>
        </div>

        <div
          className="relative z-10 text-xs pt-4 flex items-center justify-between"
          style={{
            borderTop: "1px solid rgba(255, 255, 255, 0.15)",
            color: "rgba(255, 255, 255, 0.7)",
          }}
        >
          <span>رِكاز المحاسبي © {new Date().getFullYear()}</span>
        </div>
      </div>
    </div>
  );
}