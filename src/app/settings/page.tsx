import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import { Palette, Building2, Users, Shield, ArrowDown, Settings } from "lucide-react";
import Link from "next/link";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <AppLayout title="الإعدادات">
      <div className="max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-content">الإعدادات العامة</h1>
          <p className="text-xs text-content-secondary mt-1">
            تخصيص النظام — الألوان، البنوك، التصنيفات، الصلاحيات
          </p>
        </div>

        {/* ✅ المظهر والألوان */}
        <div className="bg-surface-card rounded-2xl border border-border p-6 space-y-4">
          <div className="flex items-center gap-3 border-b border-border pb-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{
                backgroundColor: "var(--theme-primary-container)",
                color: "var(--theme-primary)",
              }}
            >
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-content">المظهر والألوان</h2>
              <p className="text-[11px] text-content-muted">
                اختر نظام الألوان المفضل — يُحفظ تلقائياً
              </p>
            </div>
          </div>

          <ThemeSwitcher variant="grid" />
        </div>

        {/* ✅ إعدادات أخرى */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SettingsLink
            href="/settings/banks"
            icon={Building2}
            title="إدارة البنوك"
            description="إضافة وتعديل البنوك المتاحة"
          />
          <SettingsLink
            href="/settings/cash-flow-mapping"
            icon={ArrowDown}
            title="تصنيف التدفقات النقدية"
            description="ربط الحسابات بالأنشطة (تشغيلي/استثماري/تمويلي)"
          />
          <SettingsLink
            href="/users"
            icon={Users}
            title="المستخدمون والصلاحيات"
            description="إدارة المستخدمين والأدوار"
          />
          <SettingsLink
            href="/organization"
            icon={Shield}
            title="بيانات المنظمة"
            description="تحديث بيانات الجمعية"
          />
        </div>
      </div>
    </AppLayout>
  );
}

function SettingsLink({
  href,
  icon: Icon,
  title,
  description,
}: {
  href: string;
  icon: any;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="bg-surface-card rounded-2xl border border-border p-5 hover:border-primary transition flex items-start gap-3 group"
    >
      <div className="w-10 h-10 rounded-xl bg-surface-muted group-hover:bg-primary-container group-hover:text-primary text-content-secondary flex items-center justify-center flex-shrink-0 transition">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <h3 className="text-sm font-bold text-content group-hover:text-primary transition">
          {title}
        </h3>
        <p className="text-[11px] text-content-secondary mt-1">{description}</p>
      </div>
    </Link>
  );
}