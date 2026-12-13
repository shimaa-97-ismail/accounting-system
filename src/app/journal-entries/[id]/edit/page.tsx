import { AppLayout } from "@/components/layout/AppLayout";
import { prisma } from "@/lib/prisma";
import { journalEntryService } from "@/services/journal-entry.service";
import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import JournalEntryForm from "../../new/JournalEntryForm";

type PageProps = { params: Promise<{ id: string }> };

export default async function EditJournalEntryPage({ params }: PageProps) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;

  let entry;
  try {
    entry = await journalEntryService.getById(id);
  } catch {
    notFound();
  }

  // ✅ منع تعديل قيد مرحّل أو ملغى
  if (entry.status !== "PENDING_REVIEW") {
    return (
      <AppLayout title="تعديل القيد">
        <div className="max-w-2xl mx-auto p-8 text-center space-y-3">
          <h1 className="text-xl font-bold text-danger">
            لا يمكن تعديل هذا القيد
          </h1>
          <p className="text-sm text-content-secondary">
            القيد في حالة «{entry.status === "POSTED" ? "مرحّل" : "ملغى"}» — القيود المرحّلة أو الملغاة لا تقبل التعديل.
          </p>
          <a
            href={`/journal-entries/${id}`}
            className="inline-block px-4 py-2 text-primary text-sm font-bold rounded-xl border border-border hover:bg-surface-muted"
          >
            عرض تفاصيل القيد
          </a>
        </div>
      </AppLayout>
    );
  }

  const [accounts, projects] = await Promise.all([
    prisma.accountChart.findMany({
      where: { isActive: true, isLeaf: true },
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
    <AppLayout title="تعديل القيد">
      <div className="space-y-5 max-w-6xl">
        <div>
          <h1 className="text-2xl font-bold text-content">تعديل القيد</h1>
          <p className="text-xs text-content-secondary mt-1 font-mono">
            {entry.entryNumber}
          </p>
        </div>

        <JournalEntryForm
          accounts={accounts}
          projects={projects}
          defaultDate={defaultDate}
          mode="edit"
          initialData={{
            id: entry.id,
            date: new Date(entry.date).toISOString().split("T")[0],
            documentNumber: entry.documentNumber,
            documentType: entry.documentType,
            reference: entry.reference,
            description: entry.description,
            projectId: entry.projectId,
            lines: entry.lines.map((l) => ({
              accountId: l.accountId,
              type: l.type,
              amount: Number(l.amount),
              description: l.description ?? "",
            })),
            attachments: entry.attachments.map((a) => ({
              id: a.id,
              fileName: a.fileName,
              fileUrl: a.fileUrl,
              fileSize: a.fileSize,
            })),
          }}
        />
      </div>
    </AppLayout>
  );
}