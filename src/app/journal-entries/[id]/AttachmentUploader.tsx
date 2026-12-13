"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Upload, FileText, X, Download, Loader2 } from "lucide-react";
import {
  uploadAttachmentAction,
  deleteAttachmentAction,
} from "@/app/actions/journal-entries";

type Attachment = {
  id: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  uploadedBy?: string;
};

export function AttachmentUploader({
  journalEntryId,
  canEdit,
  initialAttachments,
}: {
  journalEntryId: string;
  canEdit: boolean;
  initialAttachments: Attachment[];
}) {
  const [attachments, setAttachments] = useState(initialAttachments);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setError(null);

    const result = await uploadAttachmentAction(journalEntryId, file);
    setIsUploading(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setAttachments([...attachments, result.data]);
    if (inputRef.current) inputRef.current.value = "";
    router.refresh();
  };

  const remove = async (id: string) => {
    if (!confirm("حذف الملف؟")) return;
    const r = await deleteAttachmentAction(id);
    if (!r.ok) return alert(r.error);
    setAttachments(attachments.filter((a) => a.id !== id));
    router.refresh();
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-3">
      {canEdit && (
        <label className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary transition">
          {isUploading ? (
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
          ) : (
            <Upload className="w-5 h-5 text-content-muted" />
          )}
          <span className="text-xs font-bold text-content-secondary">
            {isUploading ? "جاري الرفع..." : "اضغط لاختيار ملف (PDF / صورة · 10MB حد أقصى)"}
          </span>
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            onChange={upload}
            accept=".pdf,.png,.jpg,.jpeg,.webp"
            disabled={isUploading}
          />
        </label>
      )}

      {error && <p className="text-xs text-danger font-bold">{error}</p>}

      {attachments.length === 0 ? (
        <p className="text-xs text-content-muted text-center py-4">لا توجد مرفقات</p>
      ) : (
        <ul className="space-y-2">
          {attachments.map((a) => (
            <li key={a.id}
              className="flex items-center justify-between bg-surface-muted p-3 rounded-xl text-xs">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <FileText className="w-4 h-4 text-primary flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-content truncate">{a.fileName}</p>
                  <p className="text-[10px] text-content-muted">
                    {formatSize(a.fileSize)}
                    {a.uploadedBy && ` · ${a.uploadedBy}`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <a href={a.fileUrl} download target="_blank" rel="noreferrer"
                  className="p-1.5 hover:bg-surface-card rounded-lg text-primary" title="تنزيل">
                  <Download className="w-3.5 h-3.5" />
                </a>
                {canEdit && (
                  <button onClick={() => remove(a.id)}
                    className="p-1.5 hover:bg-rose-50 rounded-lg text-danger" title="حذف">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}