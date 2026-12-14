"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Save, Loader2, Plus, X, Upload, FileText, Trash2,
  Building2, Layers, CheckCircle2,
} from "lucide-react";
import { updateProjectAction } from "@/app/actions/projects";
import {AttachmentList} from "@/components/attachments/AttachmentList"
const fmt = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2 });

const TYPE_LABELS: Record<string, string> = {
  ASSET: "أصول",
  LIABILITY: "التزامات",
  EQUITY: "حقوق ملكية",
  REVENUE: "إيرادات",
  EXPENSE: "مصروفات",
};

type Props = {
  project: any;
  users: { id: string; name: string; role: string }[];
  allAccounts: { id: string; code: string; name: string; type: string }[];
};

export default function EditProjectClient({ project, users, allAccounts }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // ============ البيانات الأساسية ============
  const [code, setCode] = useState(project.code);
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description ?? "");
  const [category, setCategory] = useState(project.category ?? "");
  const [status, setStatus] = useState(project.status);
  const [budget, setBudget] = useState(Number(project.budget));
  const [fiscalYear, setFiscalYear] = useState(project.fiscalYear ?? "");
  const [startDate, setStartDate] = useState(
    project.startDate ? new Date(project.startDate).toISOString().split("T")[0] : ""
  );
  const [endDate, setEndDate] = useState(
    project.endDate ? new Date(project.endDate).toISOString().split("T")[0] : ""
  );
  const [location, setLocation] = useState(project.location ?? "");
  const [beneficiaryCount, setBeneficiaryCount] = useState(project.beneficiaryCount ?? 0);
  const [managerId, setManagerId] = useState(project.managerId ?? "");
  const [accountantId, setAccountantId] = useState(project.accountantId ?? "");

  // ============ بنود الشجرة ============
  const [selectedAccountIds, setSelectedAccountIds] = useState<string[]>(
    project.accountCharts.map((a: any) => a.id)
  );

  // ============ الوثائق ============
  const [attachments, setAttachments] = useState<string[]>(project.attachments ?? []);
  const [newFile, setNewFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async () => {
    if (!newFile) return;
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", newFile);
      formData.append("projectId", project.id);

      const res = await fetch("/api/projects/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "فشل الرفع");

      setAttachments([...attachments, data.url]);
      setNewFile(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setUploading(false);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(attachments.filter((_, i) => i !== index));
  };

  // ============ حفظ ============
  const handleSave = () => {
    setError(null);

    startTransition(async () => {
      const result = await updateProjectAction(project.id, {
        code,
        name,
        description: description || undefined,
        category: category || undefined,
        status,
        budget,
        fiscalYear: fiscalYear || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        location: location || undefined,
        beneficiaryCount,
        managerId: managerId || undefined,
        accountantId: accountantId || undefined,
        accountChartIds: selectedAccountIds,
        // attachments,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      router.push(`/projects/${project.id}`);
      router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      {/* Card 1: البيانات الأساسية */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold border-b border-border pb-2">البيانات الأساسية</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold">كود المشروع *</label>
            <input value={code} onChange={(e) => setCode(e.target.value)} required
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono" />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">اسم المشروع *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="font-bold">الوصف</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl resize-none" />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">التصنيف</label>
            <input value={category} onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">الحالة</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
              <option value="ACTIVE">نشط</option>
              <option value="COMPLETED">مكتمل</option>
              <option value="ON_HOLD">متوقف</option>
              <option value="CANCELLED">ملغى</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">الموازنة</label>
            <input type="number" value={budget || ""} onChange={(e) => setBudget(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono" dir="ltr" />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">السنة المالية</label>
            <input value={fiscalYear} onChange={(e) => setFiscalYear(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl" placeholder="2025/2026" />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">تاريخ البداية</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">تاريخ النهاية</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl" />
          </div>
          
          <div className="space-y-1.5">
            <label className="font-bold">مدير المشروع</label>
            <select value={managerId} onChange={(e) => setManagerId(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
              <option value="">— بدون —</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">المحاسب</label>
            <select value={accountantId} onChange={(e) => setAccountantId(e.target.value)}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
              <option value="">— بدون —</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Card 2: بنود الشجرة */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Layers className="w-4 h-4" /> بنود الشجرة المرتبطة ({selectedAccountIds.length})
          </h2>
        </div>

        <AccountSelector
          allAccounts={allAccounts}
          selected={selectedAccountIds}
          onChange={setSelectedAccountIds}
        />
      </div>

      {/* Card 3: الوثائق */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <FileText className="w-4 h-4" /> الوثائق ({attachments.length})
          </h2>
        </div>

        {/* رفع ملف */}
        {/* <div className="space-y-2">
          <label className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary">
            <Upload className="w-5 h-5 text-content-muted" />
            <span className="text-xs font-bold text-content-secondary">
              {newFile ? newFile.name : "اختر ملف (PDF / صورة / Word)"}
            </span>
            <input
              type="file"
              className="hidden"
              onChange={(e) => setNewFile(e.target.files?.[0] ?? null)}
              accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
            />
          </label>
          {newFile && (
            <button
              type="button"
              onClick={handleUpload}
              disabled={uploading}
              className="w-full px-4 py-2 text-primary-on text-xs font-bold rounded-xl disabled:opacity-50"
              style={{ backgroundColor: "var(--theme-primary)" }}
            >
              {uploading ? "جاري الرفع..." : "رفع الملف"}
            </button>
          )}
        </div> */}

        {/* قائمة الملفات */}
        {/* {attachments.length > 0 && (
          <ul className="space-y-2">
            {attachments.map((url, i) => (
              <li key={i} className="flex items-center justify-between bg-surface-muted p-3 rounded-xl text-xs">
                <a href={url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-primary hover:underline">
                  <FileText className="w-4 h-4" />
                  {url.split("/").pop()}
                </a>
                <button type="button" onClick={() => removeAttachment(i)}
                  className="text-danger hover:bg-rose-50 p-1 rounded">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )} */}

        {/* Card 3: الوثائق */}
<div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
  <AttachmentList
    projectId={project.id}
    initialAttachments={project.attachments || []}
    title="وثائق المشروع"
  />
</div>
      </div>

      {error && <p className="text-xs text-danger font-bold">{error}</p>}

      {/* Actions */}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => router.back()}
          className="px-4 py-2.5 text-sm font-semibold text-content-secondary hover:bg-surface-muted rounded-xl">
          إلغاء
        </button>
        <button type="button" onClick={handleSave} disabled={isPending}
          className="flex items-center gap-2 px-5 py-2.5 text-primary-on text-sm font-bold rounded-xl shadow disabled:opacity-50"
          style={{ backgroundColor: "var(--theme-primary)" }}>
          {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {isPending ? "جاري الحفظ..." : "حفظ التعديلات"}
        </button>
      </div>
    </div>
  );
}

// ============ Account Selector ============

function AccountSelector({
  allAccounts,
  selected,
  onChange,
}: {
  allAccounts: { id: string; code: string; name: string; type: string }[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const filtered = allAccounts.filter(
    (a) =>
      !selected.includes(a.id) &&
      (a.name.toLowerCase().includes(search.toLowerCase()) ||
        a.code.includes(search))
  );

  return (
    <div className="space-y-3">
      {/* Selected accounts */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map((id) => {
            const acc = allAccounts.find((a) => a.id === id);
            if (!acc) return null;
            return (
              <span key={id}
                className="inline-flex items-center gap-1 px-2 py-1 bg-primary-container text-primary text-[11px] font-bold rounded-lg border border-border">
                <span className="font-mono">{acc.code}</span>
                <span>{acc.name}</span>
                <button onClick={() => onChange(selected.filter((s) => s !== id))}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Add button */}
      <div className="relative">
        <button type="button" onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-1 px-3 py-2 text-xs font-bold text-primary bg-primary-container border border-border rounded-xl hover:opacity-90">
          <Plus className="w-3.5 h-3.5" /> إضافة بند
        </button>

        {isOpen && (
          <div className="absolute top-full mt-2 w-full max-w-md bg-surface-card border border-border rounded-xl shadow-lg z-10 p-3">
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالكود أو الاسم..."
              className="w-full px-3 py-2 mb-2 bg-surface-muted border border-border rounded-lg text-xs" />
            <div className="max-h-60 overflow-y-auto space-y-1">
              {filtered.length === 0 ? (
                <p className="text-xs text-content-muted text-center py-2">لا توجد نتائج</p>
              ) : (
                filtered.slice(0, 30).map((acc) => (
                  <button key={acc.id} type="button"
                    onClick={() => {
                      onChange([...selected, acc.id]);
                      setIsOpen(false);
                      setSearch("");
                    }}
                    className="w-full text-right px-3 py-2 hover:bg-surface-muted rounded-lg text-xs">
                    <span className="font-mono text-content-muted">{acc.code}</span>
                    {" — "}{acc.name}
                    <span className="text-[10px] text-content-muted mr-2">({TYPE_LABELS[acc.type] ?? acc.type})</span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}