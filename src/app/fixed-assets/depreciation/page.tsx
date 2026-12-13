// src/app/fixed-assets/depreciation/page.tsx
import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import DepreciationRunner from "./DepreciationRunner";

export default async function DepreciationPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const now = new Date();
  const currentFiscalYear = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;

  return (
    <AppLayout title="تشغيل الإهلاك">
      <div className="max-w-6xl space-y-5">
        <div>
          <h1 className="text-2xl font-bold">تشغيل الإهلاك</h1>
          <p className="text-xs text-content-secondary mt-1">
            حساب وترحيل إهلاك الأصول لفترة محددة — القيود تُنشأ تلقائياً
          </p>
        </div>
        <DepreciationRunner defaultFiscalYear={currentFiscalYear} />
      </div>
    </AppLayout>
  );
}