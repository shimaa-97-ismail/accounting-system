"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle, Trash2, ArrowRight, Edit2 } from "lucide-react";
import {
  postJournalEntryAction,
  cancelJournalEntryAction,
  deleteJournalEntryAction,
} from "@/app/actions/journal-entries";
import Link from "next/link";

export function EntryActions({ id, status }: { id: string; status: string }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const run = (fn: () => Promise<any>, confirmMsg?: string) => {
    if (confirmMsg && !confirm(confirmMsg)) return;
    startTransition(async () => {
      const r = await fn();
      if (!r.ok) return alert(r.error);
      if (fn === deleteJournalEntryAction) router.push("/journal-entries");
      router.refresh();
    });
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Link
        href="/journal-entries"
        className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-content-secondary hover:bg-surface-muted rounded-xl"
      >
        <ArrowRight className="w-3.5 h-3.5" /> القائمة
      </Link>

      {status === "PENDING_REVIEW" && (
        <>
          <Link
            href={`/journal-entries/${id}/edit`}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-primary bg-primary-container border border-border rounded-xl hover:opacity-90"
          >
            <Edit2 className="w-3.5 h-3.5" /> تعديل
          </Link>
          <button
            onClick={() =>
              run(() => cancelJournalEntryAction(id), "إلغاء القيد؟")
            }
            disabled={isPending}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl hover:bg-amber-100 disabled:opacity-50"
          >
            <XCircle className="w-3.5 h-3.5" /> إلغاء
          </button>
          <button
            onClick={() =>
              run(() => deleteJournalEntryAction(id), "حذف القيد نهائياً؟")
            }
            disabled={isPending}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" /> حذف
          </button>
          <button
            onClick={() => run(() => postJournalEntryAction(id))}
            disabled={isPending}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-primary-on rounded-xl shadow disabled:opacity-50"
            style={{ backgroundColor: "var(--theme-primary)" }}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isPending ? "جاري..." : "ترحيل القيد"}
          </button>
        </>
      )}
    </div>
  );
}
