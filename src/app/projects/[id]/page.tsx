import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { ProjectService } from "@/services/project.service";
import ProjectDetailsClient from "./ProjectDetailsClient";
import { serializePrisma } from "@/lib/serialize"; 
import { prisma } from "@/lib/prisma";
type Props = { params: Promise<{ id: string }> };

export default async function ProjectDetailsPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;

  // ✅ جلب البيانات
  const result = await ProjectService.getDetails(id);
  if (!result) notFound();
  // ✅ جلب البنوك + المرفقات
  const [banks, attachments] = await Promise.all([
    prisma.bank.findMany({
      where: { isActive: true },
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.attachment.findMany({
      where: { projectId: id },
      include: {
        uploadedBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);
const serializedData = serializePrisma({   project: result.project,
    kpi: result.kpi,
    journalEntries: result.journalEntries,
    banks,
    attachments,});
  return (
    <AppLayout title="تفاصيل المشروع">
      <ProjectDetailsClient
        project={serializedData.project}
          kpi={serializedData.kpi}
        journalEntries={serializedData.journalEntries}
         banks={serializedData.banks}  
         attachments={serializedData.attachments} 
      />
    </AppLayout>
  );
}