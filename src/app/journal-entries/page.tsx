import { AppLayout } from "@/components/layout/AppLayout";
import Link from "next/link";
import { Plus, FileText, ArrowRight, ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { journalEntryService } from "@/services/journal-entry.service";
import { StatusBadge, DocumentTypeBadge } from "@/components/journal-entries/StatusBadge";
import { Filters } from "@/components/journal-entries/Filters";
import { EntryRowActions } from "@/components/journal-entries/EntryRowActions";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

type PageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function JournalEntriesPage({ searchParams }: PageProps) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const sp = await searchParams;
  const filters = {
    status: sp.status as any,
    projectId: sp.projectId as string | undefined,
    fromDate: sp.fromDate as string | undefined,
    toDate: sp.toDate as string | undefined,
    search: sp.search as string | undefined,
    page: Number(sp.page ?? 1),
    pageSize: 20,
  };

  const [result, projects] = await Promise.all([
    journalEntryService.list(filters),
    prisma.project.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  const { data: entries, total, page, totalPages } = result;

  return (
    <AppLayout title="القيود اليومية">
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-content">القيود اليومية</h1>
            <p className="text-xs text-content-secondary mt-1">
              إجمالي {total} قيد — صفحة {page} من {totalPages || 1}
            </p>
          </div>
          <Link
            href="/journal-entries/new"
            className="flex items-center gap-2 px-5 py-2.5 text-primary-on text-xs font-bold rounded-xl shadow-sm hover:opacity-90 transition"
            style={{ backgroundColor: "var(--theme-primary)" }}
          >
            <Plus className="w-4 h-4" /> قيد جديد
          </Link>
        </div>

        {/* Filters */}
        <Filters projects={projects} />

        {/* Table */}
        {entries.length === 0 ? (
          <div className="bg-surface-card border border-dashed border-border rounded-2xl p-12 text-center">
            <FileText className="w-12 h-12 mx-auto text-content-muted mb-3" />
            <h3 className="text-sm font-bold text-content mb-1">لا توجد قيود</h3>
            <p className="text-xs text-content-secondary mb-4">
              ابدأ بإنشاء أول قيد يومي للمشروع
            </p>
            <Link
              href="/journal-entries/new"
              className="inline-flex items-center gap-2 px-4 py-2 text-primary-on text-xs font-bold rounded-xl"
              style={{ backgroundColor: "var(--theme-primary)" }}
            >
              <Plus className="w-4 h-4" /> إنشاء قيد
            </Link>
          </div>
        ) : (
          <div className="bg-surface-card rounded-2xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface-muted text-content-secondary text-[11px] uppercase">
                  <tr>
                    <th className="px-4 py-3 text-right">التاريخ</th>
                    <th className="px-4 py-3 text-right">رقم القيد</th>
                    <th className="px-4 py-3 text-right">رقم المستند</th>
                    <th className="px-4 py-3 text-right">النوع</th>
                    <th className="px-4 py-3 text-right">الوصف</th>
                    <th className="px-4 py-3 text-right">المشروع</th>
                    <th className="px-4 py-3 text-right">المبلغ</th>
                    <th className="px-4 py-3 text-right">الحالة</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {entries.map((e) => {
                    const totalAmount = e.lines
                      .filter((l) => l.type === "DEBIT")
                      .reduce((s, l) => s + Number(l.amount), 0);

                    return (
                      <tr key={e.id} className="hover:bg-surface-muted/40 transition">
                        <td className="px-4 py-3 text-xs text-content-secondary">
                          {new Date(e.date).toLocaleDateString("ar-EG")}
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/journal-entries/${e.id}`}
                            className="font-mono text-xs font-bold text-primary hover:underline"
                          >
                            {e.entryNumber}
                          </Link>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-content-secondary">
                          {e.documentNumber || "—"}
                        </td>
                        <td className="px-4 py-3">
                          <DocumentTypeBadge type={e.documentType} />
                        </td>
                        <td className="px-4 py-3 text-xs text-content max-w-[200px] truncate">
                          {e.description || "—"}
                        </td>
                        <td className="px-4 py-3 text-xs text-content-secondary">
                          {e.project?.name || "—"}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs font-bold text-content text-left" dir="ltr">
                          {totalAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={e.status as any} />
                        </td>
                        <td className="px-4 py-3 text-center">
                          <EntryRowActions id={e.id} status={e.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="border-t border-border bg-surface-muted/40 px-4 py-3 flex items-center justify-between text-xs">
                <span className="text-content-secondary">
                  عرض {(page - 1) * 20 + 1}–{Math.min(page * 20, total)} من {total}
                </span>
                <div className="flex items-center gap-1">
                  {page > 1 && (
                    <Link
                      href={`/journal-entries?page=${page - 1}`}
                      className="px-3 py-1.5 hover:bg-surface-card rounded-lg flex items-center gap-1"
                    >
                      <ArrowRight className="w-3.5 h-3.5" /> السابق
                    </Link>
                  )}
                  <span className="px-3 py-1.5 font-bold">{page}</span>
                  {page < totalPages && (
                    <Link
                      href={`/journal-entries?page=${page + 1}`}
                      className="px-3 py-1.5 hover:bg-surface-card rounded-lg flex items-center gap-1"
                    >
                      التالي <ArrowLeft className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}