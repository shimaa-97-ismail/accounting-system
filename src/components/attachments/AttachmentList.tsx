"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Upload, Download, Trash2, Loader2, FolderOpen, FileText,
} from "lucide-react";

type Attachment = {
  id: string;
  name: string;
  url: string;
  type: string;
  size: number;
  uploadedBy?: { id: string; name: string };
  createdAt: string;
};

type Props = {
  /** واحد بس من دول */
  projectId?: string;
  journalEntryId?: string;
  /** */
  initialAttachments: Attachment[];
  canEdit?: boolean;
  title?: string;
};

const fmtSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

const getFileIcon = (type: string) => {
  if (type.includes("pdf")) return "📄";
  if (type.includes("image")) return "🖼️";
  if (type.includes("word") || type.includes("document")) return "📝";
  if (type.includes("excel") || type.includes("spreadsheet")) return "📊";
  return "📎";
};

export function AttachmentList({
  projectId,
  journalEntryId,
  initialAttachments,
  canEdit = true,
  title = "المرفقات",
}: Props) {
    const router = useRouter();
  const [attachments, setAttachments] = useState(initialAttachments);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      if (projectId) formData.append("projectId", projectId);
      if (journalEntryId) formData.append("journalEntryId", journalEntryId);

      const res = await fetch("/api/attachments", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "فشل الرفع");

      setAttachments([data.data, ...attachments]);
      if (fileInputRef.current) fileInputRef.current.value = "";
        // ✅ إعادة تحميل الصفحة (عشان Server Component يجيب البيانات الجديدة)
      router.refresh();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`حذف "${name}"؟`)) return;

    try {
      const res = await fetch(`/api/attachments/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "فشل الحذف");

      setAttachments(attachments.filter((a) => a.id !== id));
   
    router.refresh();
    } catch (e: any) {
      alert(e.message);
    }
  };

  return (
    <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-border pb-2">
        <h2 className="text-sm font-bold flex items-center gap-2">
          <FolderOpen className="w-4 h-4" /> {title} ({attachments.length})
        </h2>
      </div>

      {/* رفع ملف */}
      {canEdit && (
        <label className="flex items-center justify-center gap-2 p-6 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary transition">
          {isUploading ? (
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          ) : (
            <Upload className="w-6 h-6 text-content-muted" />
          )}
          <span className="text-xs font-bold text-content-secondary">
            {isUploading ? "جاري الرفع..." : "اضغط لاختيار ملف (PDF، صورة، Word، Excel — 10MB)"}
          </span>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleUpload}
            accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx"
            disabled={isUploading}
          />
        </label>
      )}

      {error && <p className="text-xs text-danger font-bold">{error}</p>}

      {/* قائمة المرفقات */}
      {attachments.length === 0 ? (
        <div className="p-8 text-center text-content-muted">
          <FileText className="w-10 h-10 mx-auto mb-2 opacity-50" />
          <p className="text-xs">لا توجد مرفقات</p>
        </div>
      ) : (
        <table className="w-full text-xs">
          <thead className="bg-surface-muted text-content-secondary text-[11px]">
            <tr>
              <th className="px-3 py-2 text-right">الملف</th>
              <th className="px-3 py-2 text-right">الحجم</th>
              <th className="px-3 py-2 text-right">رفعه</th>
              <th className="px-3 py-2 text-right">التاريخ</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {attachments.map((att) => (
              <tr key={att.id} className="hover:bg-surface-muted/40">
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{getFileIcon(att.type)}</span>
                    <span className="font-semibold truncate max-w-[200px]">{att.name}</span>
                  </div>
                </td>
                <td className="px-3 py-2 font-mono text-[11px]" dir="ltr">
                  {fmtSize(att.size)}
                </td>
                <td className="px-3 py-2 text-content-secondary">
                  {att.uploadedBy?.name || "—"}
                </td>
                <td className="px-3 py-2 text-content-secondary">
                  {new Date(att.createdAt).toLocaleDateString("ar-EG")}
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center justify-end gap-1">
                    <a
                      href={att.url}
                      download
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 hover:bg-primary-container rounded-lg text-primary"
                      title="تحميل"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                    {canEdit && (
                      <button
                        onClick={() => handleDelete(att.id, att.name)}
                        className="p-1.5 hover:bg-rose-50 rounded-lg text-danger"
                        title="حذف"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}