"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2 } from "lucide-react";

type Props = {
  organization: any | null;   // ← null لو مفيش
};

export default function EditOrganizationClient({ organization }: Props) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isNew = !organization;

  const [form, setForm] = useState({
    name: organization?.name ?? "",
    shortName: organization?.shortName ?? "",
    description: organization?.description ?? "",
    mission: organization?.mission ?? "",
    vision: organization?.vision ?? "",
    address: organization?.address ?? "",
    city: organization?.city ?? "",
    governorate: organization?.governorate ?? "",
    taxNumber: organization?.taxNumber ?? "",
    registrationNumber: organization?.registrationNumber ?? "",
    foundedYear: organization?.foundedYear ?? new Date().getFullYear(),
    phone: organization?.phone ?? "",
    email: organization?.email ?? "",
    website: organization?.website ?? "",
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSaving(true);

    try {
      const url = isNew
        ? "/api/organization"
        : `/api/organization/${organization.id}`;
      const method = isNew ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "فشل الحفظ");

      router.push("/organization");
      router.refresh();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {/* البيانات الأساسية */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold border-b border-border pb-2">
          البيانات الأساسية
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold">اسم المنظمة *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">الاسم المختصر</label>
            <input
              type="text"
              value={form.shortName}
              onChange={(e) => setForm({ ...form, shortName: e.target.value })}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="font-bold">الوصف</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl resize-none"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="font-bold">الرسالة</label>
            <textarea
              rows={2}
              value={form.mission}
              onChange={(e) => setForm({ ...form, mission: e.target.value })}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl resize-none"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="font-bold">الرؤية</label>
            <textarea
              rows={2}
              value={form.vision}
              onChange={(e) => setForm({ ...form, vision: e.target.value })}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl resize-none"
            />
          </div>
        </div>
      </div>

      {/* البيانات القانونية */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold border-b border-border pb-2">
          البيانات القانونية
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold">رقم قيد التضامن</label>
            <input
              type="text"
              value={form.registrationNumber}
              onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">الرقم الضريبي</label>
            <input
              type="text"
              value={form.taxNumber}
              onChange={(e) => setForm({ ...form, taxNumber: e.target.value })}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">سنة التأسيس</label>
            <input
              type="number"
              value={form.foundedYear}
              onChange={(e) => setForm({ ...form, foundedYear: parseInt(e.target.value) || 0 })}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono"
            />
          </div>
        </div>
      </div>

      {/* العنوان */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold border-b border-border pb-2">العنوان</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold">المدينة</label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">المحافظة</label>
            <input
              type="text"
              value={form.governorate}
              onChange={(e) => setForm({ ...form, governorate: e.target.value })}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-3">
            <label className="font-bold">العنوان التفصيلي</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
            />
          </div>
        </div>
      </div>

      {/* التواصل */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold border-b border-border pb-2">التواصل</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold">الهاتف</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">البريد الإلكتروني</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold">الموقع</label>
            <input
              type="url"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl"
              dir="ltr"
            />
          </div>
        </div>
      </div>

      {error && <p className="text-xs text-danger font-bold">{error}</p>}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2.5 text-sm font-semibold text-content-secondary hover:bg-surface-muted rounded-xl"
        >
          إلغاء
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="flex items-center gap-2 px-5 py-2.5 text-primary-on text-sm font-bold rounded-xl shadow disabled:opacity-50"
          style={{ backgroundColor: "var(--theme-primary)" }}
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {isSaving ? "جاري الحفظ..." : isNew ? "إضافة" : "حفظ التعديلات"}
        </button>
      </div>
    </form>
  );
}