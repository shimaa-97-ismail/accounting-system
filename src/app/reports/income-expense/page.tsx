import { AppLayout } from "@/components/layout/AppLayout";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import IncomeExpenseClient from "./IncomeExpenseClient";
// import { getPeriodRange } from "@/lib/periods";

export default async function IncomeExpensePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const projects = await prisma.project.findMany({
    select: { id: true, name: true, code: true },
    orderBy: { name: "asc" },
  });

  // السنة المالية الحالية (لو احنا في 2025/2026 → fy = 2025)
  const now = new Date();
  const currentFiscalYear =
    now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;

  return (
    <AppLayout title=" قائمة الإيرادات والمصروفات (قائمه الدخل)">
      <IncomeExpenseClient
        projects={projects}
        defaultFiscalYear={currentFiscalYear}
      />
    </AppLayout>
  );
}