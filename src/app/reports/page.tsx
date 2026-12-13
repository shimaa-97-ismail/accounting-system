// src/app/reports/page.tsx
import { AppLayout } from "@/components/layout/AppLayout";
import Link from "next/link";
import {
  TrendingUp,
  Scale,
  Building2,
  Wallet,
  ArrowLeft,
  ArrowDown,
} from "lucide-react";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

type ReportCard = {
  href: string;
  title: string;
  description: string;
  icon: any;
  color: string;
  available: boolean;
};

const REPORTS: ReportCard[] = [
  {
    href: "/reports/income-expense",
    title:  " قائمة الإيرادات والمصروفات (قائمه الدخل)",
    description: "ملخص الإيرادات والمصروفات للفترة المحددة مع حساب الفائض/العجز",
    icon: TrendingUp,
    color: "emerald",
    available: true,
  },
  {
    href: "/reports/trial-balance",
    title: "ميزان المراجعة",
    description: "أرصدة كل الحسابات (مدين ودائن) مع التأكد من التوازن",
    icon: Scale,
    color: "blue",
    available: true,   
  },
  {
    href: "/reports/balance-sheet",
    title: "قائمة المركز المالي",
    description: "الأصول والالتزامات وحقوق الملكية في تاريخ محدد",
    icon: Building2,
    color: "amber",
    available: true,
  },
   {
    href: "/reports/cash-flow",   
    title: "قائمة التدفقات النقدية",
    description: "الحركة الفعلية للنقدية في الأنشطة التشغيلية والاستثمارية والتمويلية",
    icon: ArrowDown,
    color: "purple",
    available: true,
  },

];

export default async function ReportsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <AppLayout title="القوائم المالية">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-content">القوائم المالية</h1>
          <p className="text-xs text-content-secondary mt-1">
            اختر القائمة المالية التي تريد عرضها
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {REPORTS.map((report) => {
            const Icon = report.icon;
            const disabled = !report.available;

            const Card = (
              <div
                className={`bg-surface-card rounded-2xl border border-border p-6 h-full transition ${
                  disabled
                    ? "opacity-60 cursor-not-allowed"
                    : "hover:border-primary hover:shadow-md cursor-pointer"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      report.color === "emerald"
                        ? "bg-emerald-100 text-emerald-700"
                        : report.color === "blue"
                        ? "bg-blue-100 text-blue-700"
                        : report.color === "amber"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-purple-100 text-purple-700"
                    }`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-content">
                        {report.title}
                      </h3>
                      {disabled && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          قريباً
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-content-secondary mt-1 leading-relaxed">
                      {report.description}
                    </p>
                  </div>
                </div>

                {!disabled && (
                  <div className="flex items-center gap-1 mt-4 text-xs font-bold text-primary">
                    <span>فتح القائمة</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            );

            return disabled ? (
              <div key={report.href}>{Card}</div>
            ) : (
              <Link key={report.href} href={report.href}>
                {Card}
              </Link>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}