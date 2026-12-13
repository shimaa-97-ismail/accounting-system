"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, FileText, Calendar, X, Loader2 } from "lucide-react";

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  ACTIVE: { label: "ساري", cls: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  ARCHIVED: { label: "مؤرشف", cls: "bg-gray-100 text-gray-700 border-gray-200" },
  REVOKED: { label: "ملغي", cls: "bg-rose-50 text-rose-800 border-rose-200" },
};

export default function DecisionsClient({
  decisions,
  organizationId,
}: {
  decisions: any[];
  organizationId: string | undefined;
}) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="max-w-5xl space-y-5">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">سجل القرارات</h1>
          <p className="text-xs text-content-secondary mt-1">
            {decisions.length} قرار
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          disabled={!organizationId}
          className="flex items-center gap-2 px-4 py-2.5 text-primary-on text-xs font-bold rounded-xl shadow disabled:opacity-50"
          style={{ backgroundColor: "var(--theme-primary)" }}
        >
          <Plus className="w-4 h-4" /> قرار جديد
        </button>
      </div>

      {/* القائمة */}
      {decisions.length === 0 ? (
        <div className="p-12 text-center border border-dashed border-border rounded-2xl">
          <FileText className="w-12 h-12 mx-auto text-content-muted mb-3" />
          <p className="text-sm text-content-muted">لا توجد قرارات مسجلة</p>
        </div>
      ) : (
        <div className="bg-surface-card rounded-2xl border border-border overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-4 py-3 text-right">رقم القرار</th>
                <th className="px-4 py-3 text-right">العنوان</th>
                <th className="px-4 py-3 text-right">التاريخ</th>
                <th className="px-4 py-3 text-right">الحالة</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {decisions.map((d) => {
                const st = STATUS_MAP[d.status];
                return (
                  <tr key={d.id} className="hover:bg-surface-muted/40">
                    <td className="px-4 py-2.5 font-mono font-bold">{d.decisionNumber}</td>
                    <td className="px-4 py-2.5 font-semibold">{d.title}</td>
                    <td className="px-4 py-2.5">{new Date(d.decisionDate).toLocaleDateString("ar-EG")}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${st.cls}`}>
                        {st.label}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <button
                        onClick={async () => {
                          if (!confirm("حذف القرار؟")) return;
                          await fetch(`/api/decisions/${d.id}`, { method: "DELETE" });
                          router.refresh();
                        }}
                        className="text-danger hover:bg-rose-50 p-1 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {isModalOpen && organizationId && (
        <AddDecisionModal
          organizationId={organizationId}
          onClose={() => setIsModalOpen(false)}
        />
      )}
    </div>
  );
}

function AddDecisionModal({ organizationId, onClose }: { organizationId: string; onClose: () => void }) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    decisionNumber: "",
    title: "",
    description: "",
    decisionDate: new Date().toISOString().split("T")[0],
    category: "إداري",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSaving(true);

    try {
      const res = await fetch("/api/decisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, organizationId }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "فشل الحفظ");

      onClose();
      router.refresh();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-surface-card w-full max-w-lg rounded-2xl border border-border">
        <div className="p-5 border-b border-border flex justify-between items-center">
          <h3 className="text-sm font-bold">قرار جديد</h3>
          <button onClick={onClose} className="text-content-muted hover:bg-surface-muted p-1.5 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-5 space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-bold">رقم القرار *</label>
                <input required value={form.decisionNumber} onChange={(e) => setForm({ ...form, decisionNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono" />
              </div>
              <div className="space-y-1.5">
                <label className="font-bold">التاريخ *</label>
                <input type="date" required value={form.decisionDate} onChange={(e) => setForm({ ...form, decisionDate: e.target.value })}
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl" />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="font-bold">العنوان *</label>
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <label className="font-bold">التفاصيل</label>
              <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl resize-none" />
            </div>
            <div className="space-y-1.5">
              <label className="font-bold">التصنيف</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl">
                <option>إداري</option>
                <option>مالي</option>
                <option>تشغيلي</option>
              </select>
            </div>
            {error && <p className="text-xs text-danger font-bold">{error}</p>}
          </div>

          <div className="p-5 border-t border-border flex justify-between">
            <button type="submit" disabled={isSaving}
              className="px-5 py-2 text-primary-on text-xs font-bold rounded-xl disabled:opacity-50"
              style={{ backgroundColor: "var(--theme-primary)" }}>
              {isSaving ? "جاري الحفظ..." : "حفظ"}
            </button>
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-semibold text-content-secondary hover:bg-surface-muted rounded-xl">
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}