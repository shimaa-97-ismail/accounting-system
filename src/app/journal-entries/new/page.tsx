import { AppLayout } from "@/components/layout/AppLayout";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import JournalEntryForm from "./JournalEntryForm";


type PageProps = {
  searchParams: Promise<{ projectId?: string }>;
};

export default async function NewJournalEntryPage({ searchParams }: PageProps) {
  const session = await auth();
  if (!session?.user) redirect("/login");

    const sp = await searchParams;
  const defaultProjectId = sp.projectId ?? "";

  const [accounts, projects] = await Promise.all([
    prisma.accountChart.findMany({
      where: { isActive: true , isLeaf: true},
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);
 const defaultDate = new Date().toISOString().split("T")[0];
  return (
    <AppLayout title="قيد يومي جديد">
      <div className="space-y-5 max-w-6xl">
        <div>
          <h1 className="text-2xl font-bold text-content">قيد يومي جديد</h1>
          <p className="text-xs text-content-secondary mt-1">
            أدخل بيانات القيد وأضف السطور — يجب أن يتساوى المدين مع الدائن
          </p>
        </div>
        <JournalEntryForm accounts={accounts} projects={projects}  defaultDate={defaultDate} defaultProjectId={defaultProjectId}  />
      </div>
    </AppLayout>
  );
}