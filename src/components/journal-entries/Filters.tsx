"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { Search, X, Loader2 } from "lucide-react";

type Option = { id: string; name: string };

export function Filters({ projects }: { projects: Option[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const update = (key: string, value: string) => {
    const sp = new URLSearchParams(params.toString());
    if (value) sp.set(key, value);
    else sp.delete(key);
    sp.delete("page");
    startTransition(() => router.push(`${pathname}?${sp.toString()}`));
  };

  const clearAll = () => {
    startTransition(() => router.push(pathname));
  };

  const hasFilters = ["status", "projectId", "fromDate", "toDate", "search"].some((k) =>
    params.get(k)
  );

  return (
    <div className="bg-surface-card border border-border rounded-2xl p-4 flex flex-wrap items-end gap-3">
      <div className="flex-1 min-w-[200px] space-y-1.5">
        <label className="text-[11px] font-bold text-content-secondary">بحث</label>
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-content-muted" />
          <input
            type="text"
            defaultValue={params.get("search") ?? ""}
            onChange={(e) => {
              const v = e.target.value;
              const timer = setTimeout(() => update("search", v), 400);
              return () => clearTimeout(timer);
            }}
            placeholder="رقم القيد، رقم المستند ..."
            className="w-full pr-10 pl-3 py-2 bg-surface-muted border border-border rounded-xl text-xs focus:outline-none focus:border-primary"
          />
        </div>
      </div>

      <div className="space-y-1.5 min-w-[140px]">
        <label className="text-[11px] font-bold text-content-secondary">الحالة</label>
        <select
          value={params.get("status") ?? ""}
          onChange={(e) => update("status", e.target.value)}
          className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl text-xs"
        >
          <option value="">الكل</option>
          <option value="PENDING_REVIEW">قيد المراجعة</option>
          <option value="POSTED">مرحّل</option>
          <option value="CANCELLED">ملغى</option>
        </select>
      </div>

      <div className="space-y-1.5 min-w-[180px]">
        <label className="text-[11px] font-bold text-content-secondary">المشروع</label>
        <select
          value={params.get("projectId") ?? ""}
          onChange={(e) => update("projectId", e.target.value)}
          className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl text-xs"
        >
          <option value="">الكل</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label className="text-[11px] font-bold text-content-secondary">من تاريخ</label>
        <input
          type="date"
          value={params.get("fromDate") ?? ""}
          onChange={(e) => update("fromDate", e.target.value)}
          className="px-3 py-2 bg-surface-muted border border-border rounded-xl text-xs"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-[11px] font-bold text-content-secondary">إلى تاريخ</label>
        <input
          type="date"
          value={params.get("toDate") ?? ""}
          onChange={(e) => update("toDate", e.target.value)}
          className="px-3 py-2 bg-surface-muted border border-border rounded-xl text-xs"
        />
      </div>

      {hasFilters && (
        <button
          onClick={clearAll}
          disabled={isPending}
          className="px-3 py-2 text-xs font-bold text-danger hover:bg-rose-50 rounded-xl flex items-center gap-1"
        >
          {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
          مسح
        </button>
      )}
    </div>
  );
}