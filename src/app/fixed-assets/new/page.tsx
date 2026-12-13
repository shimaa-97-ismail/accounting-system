// src/app/fixed-assets/new/page.tsx
import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { fixedAssetService } from "@/services/fixed-asset.service";
import { prisma } from "@/lib/prisma";
import AssetForm from "./AssetForm";

export default async function NewAssetPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const [accounts, projects] = await Promise.all([
    fixedAssetService.getAccounts(),
    prisma.project.findMany({ select: { id: true, name: true, code: true }, orderBy: { name: "asc" } }),
  ]);
console.log("paymentAccounts in AssetForm:", accounts);

  return (
    <AppLayout title="أصل جديد">
      <div className="max-w-4xl space-y-5">
        <h1 className="text-2xl font-bold">إضافة أصل ثابت جديد</h1>
        <AssetForm
          assetAccounts={accounts.assets}
          expenseAccounts={accounts.expenses}
          accumulatedAccounts={accounts.accumulated}
          paymentAccounts={accounts.payments} 
          projects={projects}
        />
      </div>
    </AppLayout>
  );
}