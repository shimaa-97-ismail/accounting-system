// src/app/settings/banks/BanksClient.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2, Landmark, Power} from "lucide-react";

type Bank = {
  id: string;
  name: string;
  code: string | null;
  isActive: boolean;
};

export default function BanksClient({ banks: initialBanks }: { banks: any[] }) {
  const router = useRouter();
  const [banks, setBanks] = useState(initialBanks);
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
 const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

 const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    setError(null);
    setIsAdding(true);

    try {
      const res = await fetch("/api/banks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          code: newCode.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "فشل الإضافة");

      setNewName("");
      setNewCode("");
      router.refresh();
      setBanks([...banks, data.data]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsAdding(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`حذف البنك "${name}"؟`)) return;

    try {
      const res = await fetch(`/api/banks/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error);

      setBanks(banks.filter((b) => b.id !== id));
      router.refresh();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleToggleActive = async (id: string, isActive: boolean) => {
    try {
      const res = await fetch(`/api/banks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !isActive }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error);

      setBanks(banks.map((b) => (b.id === id ? { ...b, isActive: !isActive } : b)));
      router.refresh();
    } catch (e: any) {
      alert(e.message);
    }
  };

  return (
    <div className="space-y-5">
      {/* إضافة بنك */}
      <form onSubmit={handleAdd} className="bg-surface-card rounded-2xl border border-border p-5 space-y-3">
        <h2 className="text-sm font-bold">إضافة بنك جديد</h2>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="اسم البنك (مثال: بنك الإسكندرية)"
            className="flex-1 px-3 py-2 bg-surface-muted border border-border rounded-xl text-xs"
            required
          />
          <input
            type="text"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
            placeholder="الكود (اختياري)"
            className="w-full sm:w-32 px-3 py-2 bg-surface-muted border border-border rounded-xl text-xs font-mono"
          />
          <button
            type="submit"
            disabled={isAdding || !newName.trim()}
            className="flex items-center justify-center gap-2 px-5 py-2 text-primary-on text-xs font-bold rounded-xl shadow disabled:opacity-50"
            style={{ backgroundColor: "var(--theme-primary)" }}
          >
            {isAdding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            {isAdding ? "جاري الإضافة..." : "إضافة"}
          </button>
        </div>
        {error && <p className="text-xs text-danger font-bold">{error}</p>}
      </form>

      {/* قائمة البنوك */}
      <div className="bg-surface-card rounded-2xl border border-border overflow-hidden">
        <div className="px-5 py-3 border-b border-border">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Landmark className="w-4 h-4" /> البنوك ({banks.length})
          </h2>
        </div>

        {banks.length === 0 ? (
          <p className="p-8 text-center text-xs text-content-muted">
            لا توجد بنوك — أضف أول بنك
          </p>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-surface-muted text-content-secondary text-[11px]">
              <tr>
                <th className="px-4 py-2.5 text-right">الاسم</th>
                <th className="px-4 py-2.5 text-right">الكود</th>
                <th className="px-4 py-2.5 text-center">الحالة</th>
                <th className="px-4 py-2.5"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {banks.map((bank) => (
                <tr key={bank.id} className="hover:bg-surface-muted/40">
                  <td className="px-4 py-2.5 font-semibold">{bank.name}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">{bank.code || "—"}</td>
                  <td className="px-4 py-2.5 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        bank.isActive
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-gray-100 text-gray-700 border-gray-200"
                      }`}
                    >
                      {bank.isActive ? "نشط" : "موقوف"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleToggleActive(bank.id, bank.isActive)}
                        className={`p-1.5 rounded ${
                          bank.isActive
                            ? "text-amber-700 hover:bg-amber-50"
                            : "text-emerald-700 hover:bg-emerald-50"
                        }`}
                        title={bank.isActive ? "إيقاف" : "تفعيل"}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(bank.id, bank.name)}
                        className="p-1.5 text-danger hover:bg-rose-50 rounded"
                        title="حذف"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}