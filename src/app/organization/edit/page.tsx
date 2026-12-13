import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import EditOrganizationClient from "./EditOrganizationClient";

export default async function EditOrganizationPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const org = await prisma.organization.findFirst();

  // ✅ لو مفيش منظمة، نمرر null (الفورم هيتعامل)
  const serialized = org ? JSON.parse(JSON.stringify(org)) : null;

  return (
    <AppLayout title={org ? "تعديل بيانات المنظمة" : "إضافة بيانات المنظمة"}>
      <div className="max-w-4xl space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-content">
            {org ? "تعديل بيانات المنظمة" : "إضافة بيانات المنظمة"}
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            {org
              ? "تحديث البيانات الأساسية والقانونية"
              : "أدخل بيانات المنظمة"}
          </p>
        </div>

        <EditOrganizationClient organization={serialized} />
      </div>
    </AppLayout>
  );
}