import { AppLayout } from "@/components/layout/AppLayout";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import TrialBalanceClient from "./TrialBalanceClient";

export default async function TrialBalancePage() {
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
    <AppLayout title="ميزان المراجعة">
      <TrialBalanceClient
        projects={projects}
        defaultFiscalYear={currentFiscalYear}
      />
    </AppLayout>
  );
}