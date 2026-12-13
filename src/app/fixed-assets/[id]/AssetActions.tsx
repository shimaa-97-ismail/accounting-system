"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Trash2, Play } from "lucide-react";
import { deleteFixedAssetAction } from "@/app/actions/fixed-assets";

export default function AssetActions({
  id,
  status,
}: {
  id: string;
  status: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleDelete = () => {
    if (!confirm("هل تريد حذف هذا الأصل نهائياً؟")) return;
    startTransition(async () => {
      const result = await deleteFixedAssetAction(id);
      if (!result.ok) {
        alert(result.error);
        return;
      }
      router.push("/fixed-assets");
      router.refresh();
    });
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Link
        href="/fixed-assets"
        className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-content-secondary hover:bg-surface-muted rounded-xl"
      >
        <ArrowRight className="w-3.5 h-3.5" /> القائمة
      </Link>

      {status === "ACTIVE" && (
        <Link
          href={`/fixed-assets/depreciation?assetId=${id}`}
          className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-primary bg-primary-container border border-border rounded-xl hover:opacity-90"
        >
          <Play className="w-3.5 h-3.5" /> تشغيل الإهلاك
        </Link>
      )}

      {(status === "ACTIVE" || status === "SUSPENDED") && (
        <button
          onClick={handleDelete}
          disabled={isPending}
          className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 disabled:opacity-50"
        >
          <Trash2 className="w-3.5 h-3.5" /> {isPending ? "جاري..." : "حذف"}
        </button>
      )}
    </div>
  );
}