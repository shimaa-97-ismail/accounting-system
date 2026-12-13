import { AppLayout } from "@/components/layout/AppLayout";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import CashFlowClient from "./CashFlowClient";

export default async function CashFlowPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const projects = await prisma.project.findMany({
    select: { id: true, name: true, code: true },
    orderBy: { name: "asc" },
  });

  const now = new Date();
  const currentFiscalYear =
    now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;

  return (
    <AppLayout title="قائمة التدفقات النقدية">
      <CashFlowClient projects={projects} defaultFiscalYear={currentFiscalYear} />
    </AppLayout>
  );
}