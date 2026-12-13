import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import OrganizationClient from "./OrganizationClient";

export default async function OrganizationPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const org = await prisma.organization.findFirst();

  // ✅ تحويل Decimal لـ plain objects
  const serialized = org ? JSON.parse(JSON.stringify(org)) : null;

  return (
    <AppLayout title="بيانات المنظمة">
      <OrganizationClient organization={serialized} />
    </AppLayout>
  );
}