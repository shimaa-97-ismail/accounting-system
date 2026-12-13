import { AppLayout } from "@/components/layout/AppLayout";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import CashFlowMappingClient from "./cashFlowMappingClient";

export default async function CashFlowMappingPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const accounts = await prisma.accountChart.findMany({
    where: { isActive: true },
    select: {
      id: true, code: true, name: true, level: true,
      parentId: true, isLeaf: true,
    },
    orderBy: { code: "asc" },
  });

  const mappings = await prisma.cashFlowAccountMapping.findMany({
    where: { fiscalYear: null },
  });

  return (
    <AppLayout title="تصنيف التدفقات النقدية">
      <div className="max-w-5xl space-y-5">
        <div>
          <h1 className="text-2xl font-bold">تصنيف التدفقات النقدية</h1>
          <p className="text-xs text-content-secondary mt-1">
            حدد تصنيف كل حساب — التصنيف الافتراضي يطبق على كل السنوات
          </p>
        </div>
        <CashFlowMappingClient accounts={accounts} mappings={mappings} />
      </div>
    </AppLayout>
  );
}