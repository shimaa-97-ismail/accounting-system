import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { serializePrisma } from "@/lib/serialize";
import EditProjectClient from "./EditProjectClient";

type Props = { params: Promise<{ id: string }> };

export default async function EditProjectPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;

  const [project, users, allAccounts] = await Promise.all([
    prisma.project.findUnique({
      where: { id },
      include: {
        accountCharts: { select: { id: true, code: true, name: true } },
      },
    }),
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true, role: true },
      orderBy: { name: "asc" },
    }),
    prisma.accountChart.findMany({
      where: { isActive: true, isLeaf: true },
      select: { id: true, code: true, name: true, type: true },
      orderBy: { code: "asc" },
    }),
  ]);

  if (!project) notFound();

  const serialized = serializePrisma({ project, users, allAccounts });

  return (
    <AppLayout title={`تعديل: ${project.name}`}>
      <div className="max-w-5xl space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-content">تعديل المشروع</h1>
          <p className="text-xs text-content-secondary mt-1">
            عدّل بيانات المشروع، بنود الشجرة، والوثائق
          </p>
        </div>

        <EditProjectClient
          project={serialized.project}
          users={serialized.users}
          allAccounts={serialized.allAccounts}
        />
      </div>
    </AppLayout>
  );
}