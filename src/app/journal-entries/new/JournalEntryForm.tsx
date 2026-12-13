"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Plus, Trash2, CheckCircle2, AlertCircle, Save, Send,
  Upload, X, FileText, Loader2, Download,
} from "lucide-react";
import {
  createJournalEntryAction,
  updateJournalEntryAction,
  postJournalEntryAction,
  uploadAttachmentAction,
  deleteAttachmentAction,
} from "@/app/actions/journal-entries";

type Line = {
  accountId: string;
  type: "DEBIT" | "CREDIT";
  amount: number;
  description: string;
};

type ExistingAttachment = {
  id: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
};

type Props = {
  accounts: { id: string; code: string; name: string }[];
  projects: { id: string; name: string; code: string }[];
  defaultDate: string;
  defaultProjectId?: string;
  mode?: "create" | "edit";
  initialData?: {
    id: string;
    date: string;
    documentNumber: string | null;
    documentType: string | null;
    reference: string | null;
    description: string | null;
    projectId: string | null;
    lines: Line[];
    attachments?: ExistingAttachment[]; // ✅ optional
  };
};

const emptyLine = (): Line => ({
  accountId: "",
  type: "DEBIT",
  amount: 0,
  description: "",
});

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"];

export default function JournalEntryForm({
  accounts,
  projects,
  defaultDate,
  defaultProjectId, 
  mode = "create",
  initialData,
}: Props) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [date, setDate] = useState(initialData?.date ?? defaultDate);
  const [documentNumber, setDocumentNumber] = useState(initialData?.documentNumber ?? "");
  const [documentType, setDocumentType] = useState(initialData?.documentType ?? "");
  const [reference, setReference] = useState(initialData?.reference ?? "");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [projectId, setProjectId] = useState(initialData?.projectId ?? defaultProjectId ?? "");

  const [lines, setLines] = useState<Line[]>(
    initialData?.lines?.length ? initialData.lines : [emptyLine(), emptyLine()]
  );

  const [existingAttachments, setExistingAttachments] = useState<ExistingAttachment[]>(
    initialData?.attachments ?? []
  );
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  const totalDebit = lines.filter((l) => l.type === "DEBIT").reduce((s, l) => s + l.amount, 0);
  const totalCredit = lines.filter((l) => l.type === "CREDIT").reduce((s, l) => s + l.amount, 0);
  const isBalanced = totalDebit > 0 && Math.abs(totalDebit - totalCredit) < 0.01;

  const updateLine = (i: number, patch: Partial<Line>) => {
    const next = [...lines];
    next[i] = { ...next[i], ...patch };
    setLines(next);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const files = Array.from(e.target.files ?? []);

    for (const f of files) {
      if (f.size > MAX_FILE_SIZE) {
        setError(`الملف "${f.name}" أكبر من 10MB`);
        return;
      }
      if (!ALLOWED_TYPES.includes(f.type)) {
        setError(`نوع الملف "${f.name}" غير مسموح (PDF أو صورة فقط)`);
        return;
      }
    }

    setPendingFiles((prev) => [...prev, ...files]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removePendingFile = (idx: number) => {
    setPendingFiles(pendingFiles.filter((_, i) => i !== idx));
  };

  const removeExistingAttachment = async (id: string) => {
    if (!confirm("حذف المرفق؟")) return;
    const result = await deleteAttachmentAction(id);
    if (!result.ok) {
      alert(result.error);
      return;
    }
    setExistingAttachments(existingAttachments.filter((a) => a.id !== id));
  };

  const handleSubmit = async (action: "save" | "post") => {
    setError(null);

    const validLines = lines.filter((l) => l.accountId && l.amount > 0);
    if (validLines.length < 2) {
      setError("يجب إدخال سطرين على الأقل بحساب ومبلغ");
      return;
    }
    if (!isBalanced) {
      setError("القيد غير متوازن");
      return;
    }

    setIsSubmitting(true);

    const payload = {
      date,
      documentNumber: documentNumber || undefined,
      documentType: documentType || undefined,
      reference: reference || undefined,
      description: description || undefined,
      projectId: projectId || undefined,
      lines: validLines,
    };

    const saveResult =
      mode === "edit"
        ? await updateJournalEntryAction(initialData!.id, payload)
        : await createJournalEntryAction(payload);

    if (!saveResult.ok) {
      setIsSubmitting(false);
      setError(saveResult.error);
      return;
    }

    const entryId = saveResult.data.id;

    if (pendingFiles.length > 0) {
      for (const file of pendingFiles) {
        const uploadRes = await uploadAttachmentAction(entryId, file);
        if (!uploadRes.ok) {
          setIsSubmitting(false);
          setError(`فشل رفع "${file.name}": ${uploadRes.error}`);
          return;
        }
      }
    }

    if (action === "post") {
      const postResult = await postJournalEntryAction(entryId);
      if (!postResult.ok) {
        setIsSubmitting(false);
        setError(`تم الحفظ لكن فشل الترحيل: ${postResult.error}`);
        return;
      }
    }

    router.push("/journal-entries");
    router.refresh();
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  return (
    <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
      {/* Header Card */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold text-content border-b border-border pb-2">
          بيانات القيد
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold text-content-secondary">التاريخ *</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl focus:outline-none focus:border-primary"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-content-secondary">رقم المستند</label>
            <input
              type="text"
              value={documentNumber}
              onChange={(e) => setDocumentNumber(e.target.value)}
              placeholder="INV-2026-001"
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono focus:outline-none focus:border-primary"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-content-secondary">نوع المستند</label>
            <select
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl focus:outline-none focus:border-primary"
            >
              <option value="">— اختر —</option>
              <option value="INVOICE">فاتورة</option>
              <option value="RECEIPT">إيصال</option>
              <option value="CONTRACT">عقد</option>
              <option value="BANK_STATEMENT">كشف حساب بنكي</option>
              <option value="OTHER">أخرى</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-content-secondary">المرجع</label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl focus:outline-none focus:border-primary"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="font-bold text-content-secondary">المشروع</label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl focus:outline-none focus:border-primary"
            >
              <option value="">بدون مشروع</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 sm:col-span-3">
            <label className="font-bold text-content-secondary">وصف القيد</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="وصف عام للقيد..."
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl focus:outline-none focus:border-primary resize-none"
            />
          </div>
        </div>
      </div>

      {/* Lines Card */}
      {/* <div className="bg-surface-card rounded-2xl border border-border overflow-hidden">
        <div className="px-5 py-3 border-b border-border">
          <h2 className="text-sm font-bold text-content">سطور القيد</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-surface-muted text-content-secondary text-[11px]">
              <tr>
                <th className="px-3 py-2.5 text-right w-[28%]">الحساب</th>
                <th className="px-3 py-2.5 text-center w-[14%]">النوع</th>
                <th className="px-3 py-2.5 text-right w-[16%]">المبلغ</th>
                <th className="px-3 py-2.5 text-right">الوصف</th>
                <th className="px-3 py-2.5 w-[6%]"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {lines.map((line, i) => (
                <tr key={i}>
                  <td className="px-3 py-2">
                    <select
                      value={line.accountId}
                      onChange={(e) => updateLine(i, { accountId: e.target.value })}
                      className="w-full px-2 py-1.5 bg-surface-muted border border-border rounded-lg"
                    >
                      <option value="">اختر الحساب</option>
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.code} — {a.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex rounded-lg overflow-hidden border border-border bg-surface-muted">
                      <button
                        type="button"
                        onClick={() => updateLine(i, { type: "DEBIT" })}
                        className={`flex-1 py-1.5 text-[11px] font-bold transition ${
                          line.type === "DEBIT"
                            ? "bg-rose-600 text-white"
                            : "text-content-secondary hover:bg-surface-card"
                        }`}
                      >
                        مدين
                      </button>
                      <button
                        type="button"
                        onClick={() => updateLine(i, { type: "CREDIT" })}
                        className={`flex-1 py-1.5 text-[11px] font-bold transition ${
                          line.type === "CREDIT"
                            ? "bg-emerald-600 text-white"
                            : "text-content-secondary hover:bg-surface-card"
                        }`}
                      >
                        دائن
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={line.amount || ""}
                      onChange={(e) => updateLine(i, { amount: parseFloat(e.target.value) || 0 })}
                      className="w-full px-2 py-1.5 bg-surface-muted border border-border rounded-lg font-mono text-left"
                      dir="ltr"
                      placeholder="0.00"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={line.description}
                      onChange={(e) => updateLine(i, { description: e.target.value })}
                      className="w-full px-2 py-1.5 bg-surface-muted border border-border rounded-lg"
                    />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <button
                      type="button"
                      onClick={() => setLines(lines.filter((_, idx) => idx !== i))}
                      disabled={lines.length <= 2}
                      className="text-danger hover:bg-rose-50 p-1.5 rounded-lg disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          type="button"
          onClick={() => setLines([...lines, emptyLine()])}
          className="w-full py-2.5 text-primary text-xs font-bold hover:bg-surface-muted flex items-center justify-center gap-1 border-t border-border"
        >
          <Plus className="w-4 h-4" /> إضافة سطر
        </button>
      </div> */}
      <div className="bg-surface-card rounded-2xl border border-border overflow-hidden">
  <div className="px-4 sm:px-5 py-3 border-b border-border">
    <h2 className="text-sm font-bold text-content">سطور القيد</h2>
  </div>

  {/* ============ Desktop / Tablet (md+) — Table ============ */}
  <div className="hidden md:block overflow-x-auto">
    <table className="w-full text-xs">
      <thead className="bg-surface-muted text-content-secondary text-[11px]">
        <tr>
          <th className="px-3 py-2.5 text-right w-[28%]">الحساب</th>
          <th className="px-3 py-2.5 text-center w-[14%]">النوع</th>
          <th className="px-3 py-2.5 text-right w-[16%]">المبلغ</th>
          <th className="px-3 py-2.5 text-right">الوصف</th>
          <th className="px-3 py-2.5 w-[6%]"></th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {lines.map((line, i) => (
          <tr key={i}>
            <td className="px-3 py-2">
              <select
                value={line.accountId}
                onChange={(e) => updateLine(i, { accountId: e.target.value })}
                className="w-full px-2 py-1.5 bg-surface-muted border border-border rounded-lg"
              >
                <option value="">اختر الحساب</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} — {a.name}
                  </option>
                ))}
              </select>
            </td>
            <td className="px-3 py-2">
              <div className="flex rounded-lg overflow-hidden border border-border bg-surface-muted">
                <button
                  type="button"
                  onClick={() => updateLine(i, { type: "DEBIT" })}
                  className={`flex-1 py-1.5 text-[11px] font-bold transition ${
                    line.type === "DEBIT"
                      ? "bg-rose-600 text-white"
                      : "text-content-secondary hover:bg-surface-card"
                  }`}
                >
                  مدين
                </button>
                <button
                  type="button"
                  onClick={() => updateLine(i, { type: "CREDIT" })}
                  className={`flex-1 py-1.5 text-[11px] font-bold transition ${
                    line.type === "CREDIT"
                      ? "bg-emerald-600 text-white"
                      : "text-content-secondary hover:bg-surface-card"
                  }`}
                >
                  دائن
                </button>
              </div>
            </td>
            <td className="px-3 py-2">
              <input
                type="number"
                step="0.01"
                min="0"
                value={line.amount || ""}
                onChange={(e) => updateLine(i, { amount: parseFloat(e.target.value) || 0 })}
                className="w-full px-2 py-1.5 bg-surface-muted border border-border rounded-lg font-mono text-left"
                dir="ltr"
                placeholder="0.00"
              />
            </td>
            <td className="px-3 py-2">
              <input
                type="text"
                value={line.description}
                onChange={(e) => updateLine(i, { description: e.target.value })}
                className="w-full px-2 py-1.5 bg-surface-muted border border-border rounded-lg"
              />
            </td>
            <td className="px-3 py-2 text-center">
              <button
                type="button"
                onClick={() => setLines(lines.filter((_, idx) => idx !== i))}
                disabled={lines.length <= 2}
                className="text-danger hover:bg-rose-50 p-1.5 rounded-lg disabled:opacity-30"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>

  {/* ============ Mobile (< md) — Cards ============ */}
  <div className="md:hidden divide-y divide-border">
    {lines.map((line, i) => (
      <div key={i} className="p-3 space-y-2 bg-surface-card">
        {/* Header */}
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-content-muted uppercase">
            سطر {i + 1}
          </span>
          <button
            type="button"
            onClick={() => setLines(lines.filter((_, idx) => idx !== i))}
            disabled={lines.length <= 2}
            className="text-danger hover:bg-rose-50 p-1.5 rounded-lg disabled:opacity-30"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Account */}
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-content-secondary">الحساب</label>
          <select
            value={line.accountId}
            onChange={(e) => updateLine(i, { accountId: e.target.value })}
            className="w-full px-2 py-2 bg-surface-muted border border-border rounded-lg text-xs"
          >
            <option value="">اختر الحساب</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.code} — {a.name}
              </option>
            ))}
          </select>
        </div>

        {/* Type + Amount (Side by side) */}
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-content-secondary">النوع</label>
            <div className="flex rounded-lg overflow-hidden border border-border bg-surface-muted">
              <button
                type="button"
                onClick={() => updateLine(i, { type: "DEBIT" })}
                className={`flex-1 py-2 text-[11px] font-bold transition ${
                  line.type === "DEBIT"
                    ? "bg-rose-600 text-white"
                    : "text-content-secondary"
                }`}
              >
                مدين
              </button>
              <button
                type="button"
                onClick={() => updateLine(i, { type: "CREDIT" })}
                className={`flex-1 py-2 text-[11px] font-bold transition ${
                  line.type === "CREDIT"
                    ? "bg-emerald-600 text-white"
                    : "text-content-secondary"
                }`}
              >
                دائن
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-content-secondary">المبلغ</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={line.amount || ""}
              onChange={(e) => updateLine(i, { amount: parseFloat(e.target.value) || 0 })}
              className="w-full px-2 py-2 bg-surface-muted border border-border rounded-lg font-mono text-left text-xs"
              dir="ltr"
              placeholder="0.00"
            />
          </div>
        </div>

        {/* Description */}
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-content-secondary">الوصف</label>
          <input
            type="text"
            value={line.description}
            onChange={(e) => updateLine(i, { description: e.target.value })}
            className="w-full px-2 py-2 bg-surface-muted border border-border rounded-lg text-xs"
            placeholder="وصف السطر..."
          />
        </div>
      </div>
    ))}
  </div>

  {/* Add Line Button */}
  <button
    type="button"
    onClick={() => setLines([...lines, emptyLine()])}
    className="w-full py-2.5 text-primary text-xs font-bold hover:bg-surface-muted flex items-center justify-center gap-1 border-t border-border"
  >
    <Plus className="w-4 h-4" /> إضافة سطر
  </button>
</div>

      {/* Attachments Card */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <h2 className="text-sm font-bold text-content flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" /> المرفقات
            {existingAttachments.length + pendingFiles.length > 0 && (
              <span className="text-xs text-content-muted">
                ({existingAttachments.length + pendingFiles.length})
              </span>
            )}
          </h2>
        </div>

        <label className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary transition">
          <Upload className="w-5 h-5 text-content-muted" />
          <span className="text-xs font-bold text-content-secondary">
            اضغط لاختيار ملفات (PDF / صورة · 10MB حد أقصى)
          </span>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={handleFileSelect}
            accept=".pdf,.png,.jpg,.jpeg,.webp"
          />
        </label>

        {existingAttachments.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-bold text-content-secondary">مرفقات محفوظة:</p>
            <ul className="space-y-2">
              {existingAttachments.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between bg-surface-muted p-3 rounded-xl text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <FileText className="w-4 h-4 text-primary flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-content truncate">{a.fileName}</p>
                      <p className="text-[10px] text-content-muted">{formatSize(a.fileSize)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <a
                      href={a.fileUrl}
                      download
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 hover:bg-surface-card rounded-lg text-primary"
                      title="تنزيل"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => removeExistingAttachment(a.id)}
                      className="p-1.5 hover:bg-rose-50 rounded-lg text-danger"
                      title="حذف"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {pendingFiles.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-bold text-amber-700">
              ملفات جديدة (هتُرفع عند الحفظ):
            </p>
            <ul className="space-y-2">
              {pendingFiles.map((f, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between bg-amber-50 border border-amber-200 p-3 rounded-xl text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <FileText className="w-4 h-4 text-amber-700 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-content truncate">{f.name}</p>
                      <p className="text-[10px] text-content-muted">{formatSize(f.size)}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removePendingFile(i)}
                    className="p-1.5 hover:bg-rose-50 rounded-lg text-danger flex-shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Totals */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-content-secondary">إجمالي المدين</span>
          <span className="font-mono font-bold text-rose-700" dir="ltr">
            {totalDebit.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-content-secondary">إجمالي الدائن</span>
          <span className="font-mono font-bold text-emerald-700" dir="ltr">
            {totalCredit.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </span>
        </div>
        <div
          className={`flex items-center justify-between p-3 rounded-xl border ${
            isBalanced
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <span className="flex items-center gap-2 text-sm font-bold">
            {isBalanced ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {isBalanced
              ? "القيد متوازن ✓"
              : `غير متوازن — الفرق: ${Math.abs(totalDebit - totalCredit).toFixed(2)}`}
          </span>
        </div>
        {error && <p className="text-xs text-danger font-bold">{error}</p>}
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row justify-end gap-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2.5 text-sm font-semibold text-content-secondary hover:bg-surface-muted rounded-xl"
        >
          إلغاء
        </button>

        <button
          type="button"
          onClick={() => handleSubmit("save")}
          disabled={!isBalanced || isSubmitting}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-surface-card border border-border text-primary text-sm font-bold rounded-xl disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> جاري الحفظ...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" /> {mode === "edit" ? "حفظ التعديلات" : "حفظ كمسودة"}
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleSubmit("post")}
          disabled={!isBalanced || isSubmitting}
          className="flex items-center justify-center gap-2 px-5 py-2.5 text-primary-on text-sm font-bold rounded-xl shadow disabled:opacity-50"
          style={{ backgroundColor: "var(--theme-primary)" }}
        >
          <Send className="w-4 h-4" />
          {isSubmitting ? "جاري..." : "حفظ وترحيل"}
        </button>
      </div>
    </form>
  );
}