import { AppLayout } from "@/components/layout/AppLayout";
import { journalEntryService } from "@/services/journal-entry.service";
import { StatusBadge, DocumentTypeBadge } from "@/components/journal-entries/StatusBadge";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { Calendar, User, FileText, FolderKanban, Clock } from "lucide-react";
import { EntryActions } from "./EntryActions";
import { AttachmentUploader } from "./AttachmentUploader";
import {prisma}from "@/lib/prisma"
import {AttachmentList} from "@/components/attachments/AttachmentList"
type PageProps = { params: Promise<{ id: string }> };

export default async function JournalEntryDetailPage({ params }: PageProps) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;
  let entry;
  let attachments;
  try {
    entry = await journalEntryService.getById(id);
     attachments = await prisma.attachment.findMany({
  where: { journalEntryId: id },
  include: { uploadedBy: { select: { id: true, name: true } } },
  orderBy: { createdAt: "desc" },
});
  } catch {
    notFound();
  }

  const totalDebit = entry.lines
    .filter((l) => l.type === "DEBIT")
    .reduce((s, l) => s + Number(l.amount), 0);
  const totalCredit = entry.lines
    .filter((l) => l.type === "CREDIT")
    .reduce((s, l) => s + Number(l.amount), 0);

  return (
    <AppLayout title="تفاصيل القيد">
      <div className="space-y-5 max-w-6xl">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold font-mono text-content">{entry.entryNumber}</h1>
              <StatusBadge status={entry.status as any} />
              <DocumentTypeBadge type={entry.documentType} />
            </div>
            <p className="text-xs text-content-secondary mt-1">
              {new Date(entry.date).toLocaleDateString("ar-EG", {
                weekday: "long", year: "numeric", month: "long", day: "numeric",
              })}
              {entry.documentNumber && ` · مستند: ${entry.documentNumber}`}
            </p>
          </div>
          <EntryActions id={entry.id} status={entry.status} />
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <InfoCard icon={<FolderKanban />} label="المشروع" value={entry.project?.name ?? "—"} />
          <InfoCard icon={<User />} label="أنشأه" value={entry.createdBy?.name ?? "—"} />
          <InfoCard icon={<Clock />} label="آخر تحديث" value={new Date(entry.updatedAt).toLocaleDateString("ar-EG")} />
          <InfoCard
            icon={<Calendar />}
            label="تاريخ الترحيل"
            value={entry.postedAt ? new Date(entry.postedAt).toLocaleDateString("ar-EG") : "—"}
          />
        </div>

        {/* Description */}
        {entry.description && (
          <div className="bg-surface-card rounded-2xl border border-border p-5">
            <h2 className="text-xs font-bold text-content-secondary mb-2">وصف القيد</h2>
            <p className="text-sm text-content leading-relaxed">{entry.description}</p>
          </div>
        )}

        {/* Lines */}
        <div className="bg-surface-card rounded-2xl border border-border overflow-hidden">
          <div className="px-5 py-3 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-bold text-content">سطور القيد</h2>
            <span className="text-xs text-content-muted">{entry.lines.length} سطر</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-muted text-content-secondary text-[11px]">
                <tr>
                  <th className="px-4 py-2.5 text-right">الحساب</th>
                  <th className="px-4 py-2.5 text-right">الوصف</th>
                  <th className="px-4 py-2.5 text-center w-[18%]">مدين</th>
                  <th className="px-4 py-2.5 text-center w-[18%]">دائن</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {entry.lines.map((l) => (
                  <tr key={l.id} className="hover:bg-surface-muted/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-content-muted">{l.account?.code}</span>
                        <span className="text-xs font-semibold">{l.account?.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-content-secondary">{l.description || "—"}</td>
                    <td className="px-4 py-3 font-mono text-xs text-rose-700 text-center bg-red" dir="ltr">
                      {l.type === "DEBIT"
                        ? Number(l.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })
                        : ""}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-emerald-700 text-center" dir="ltr">
                      {l.type === "CREDIT"
                        ? Number(l.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })
                        : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-surface-muted font-bold">
                <tr>
                  <td colSpan={2} className="px-4 py-3 text-xs text-right">الإجمالي</td>
                  <td className="px-4 py-3 font-mono text-xs text-rose-700 text-center" dir="ltr">
                    {totalDebit.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-emerald-700 text-center" dir="ltr">
                    {totalCredit.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Attachments */}
        <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-bold text-content">المرفقات</h2>
            <span className="text-xs text-content-muted">({entry.attachments.length})</span>
          </div>
          {/* <AttachmentUploader
            journalEntryId={entry.id}
            canEdit={entry.status === "PENDING_REVIEW"}
            initialAttachments={entry.attachments.map((a) => ({
              id: a.id,
              fileName: a.fileName,
              fileUrl: a.fileUrl,
              fileSize: a.fileSize,
              uploadedBy: a.uploadedBy?.name,
            }))}
          /> */}
          <AttachmentList
  journalEntryId={entry.id}
  initialAttachments={attachments}
  canEdit={entry.status === "PENDING_REVIEW"}
  title="مرفقات القيد"
/>
        </div>
      </div>
    </AppLayout>
  );
}

function InfoCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-surface-card p-4 rounded-2xl border border-border">
      <div className="flex items-center gap-2 text-content-muted mb-1 [&>svg]:w-4 [&>svg]:h-4">
        {icon}
        <span className="text-[11px] font-semibold">{label}</span>
      </div>
      <p className="text-sm font-bold text-content truncate">{value}</p>
    </div>
  );
}