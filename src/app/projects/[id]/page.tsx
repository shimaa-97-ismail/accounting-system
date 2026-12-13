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

  const data = await ProjectService.getDetails(id);
  if (!data) notFound();

   // ✅ جلب البنوك
  const banks = await prisma.bank.findMany({
    where: { isActive: true },
    select: { id: true, name: true, code: true },
    orderBy: { name: "asc" },
  });
const serializedData = serializePrisma({ ...data, banks });
  return (
    <AppLayout title="تفاصيل المشروع">
      <ProjectDetailsClient
        project={serializedData.project}
          kpi={serializedData.kpi}
        journalEntries={serializedData.journalEntries}
         banks={serializedData.banks}  
      />
    </AppLayout>
  );
}