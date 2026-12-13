"use client";

import { useState, useTransition, useRef, useEffect, useLayoutEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  MoreHorizontal, Eye, CheckCircle2, XCircle, Trash2, Edit2,
} from "lucide-react";
import {
  postJournalEntryAction,
  cancelJournalEntryAction,
  deleteJournalEntryAction,
} from "@/app/actions/journal-entries";

type Props = {
  id: string;
  status: string;
};

const MENU_WIDTH = 180;
const MENU_HEIGHT = 50;
const GAP = 4;
const PADDING = 8;

export function EntryRowActions({ id, status }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const [isPending, startTransition] = useTransition();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // ✅ حساب الموضع
  const openMenu = () => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();

    // ===== حساب top =====
    let top = rect.bottom + GAP;
    let position: "top" | "bottom" = "bottom";

    // لو القائمة هتخرج من تحت، افتح فوق
    if (top + MENU_HEIGHT > window.innerHeight - PADDING) {
      const topAbove = rect.top - MENU_HEIGHT - GAP;
      if (topAbove >= PADDING) {
        top = topAbove;
        position = "top";
      } else {
        // مفيش مساحة فوق ولا تحت — حطها في أقرب مكان
        top = Math.max(PADDING, window.innerHeight - MENU_HEIGHT - PADDING);
      }
    }

    // ===== حساب left =====
    // القائمة تفتح ناحية اليسار من الزر (لأن الجدول في RTL)
    let left = rect.left - MENU_WIDTH + rect.width;

    // لو خرجت من الشمال، حطها على الشمال
    if (left < PADDING) left = PADDING;

    // لو خرجت من اليمين، حطها على اليمين
    if (left + MENU_WIDTH > window.innerWidth - PADDING) {
      left = window.innerWidth - MENU_WIDTH - PADDING;
    }

    setCoords({ top, left });
    setIsOpen(true);
  };

  // ✅ إغلاق عند الضغط برة
  useEffect(() => {
    if (!isOpen) return;

    const handleClick = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleScroll = () => setIsOpen(false);
    const handleResize = () => setIsOpen(false);

    document.addEventListener("mousedown", handleClick);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", handleResize);

    return () => {
      document.removeEventListener("mousedown", handleClick);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleResize);
    };
  }, [isOpen]);

  // ✅ إغلاق عند scroll/resize بعد الفتح
  useLayoutEffect(() => {
    if (!isOpen) return;
    
    const handleScroll = () => setIsOpen(false);
    window.addEventListener("scroll", handleScroll, true);
    return () => window.removeEventListener("scroll", handleScroll, true);
  }, [isOpen]);

  const handle = (fn: () => Promise<any>, confirmMsg?: string) => {
    if (confirmMsg && !confirm(confirmMsg)) return;
    setIsOpen(false);
    startTransition(async () => {
      const result = await fn();
      if (!result.ok) {
        alert(result.error);
        return;
      }
      router.refresh();
    });
  };

  return (
    <>
      <button
        ref={buttonRef}
        onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
        disabled={isPending}
        className="p-1.5 hover:bg-surface-muted rounded-lg text-content-muted"
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>

      {isOpen && (
        <>
          {/* ✅ طبقة شفافة للإغلاق عند الضغط */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />

          {/* ✅ القائمة */}
          <div
            ref={menuRef}
            className="fixed z-50 bg-surface-card border border-border rounded-xl shadow-2xl py-1 animate-in fade-in zoom-in-95"
            style={{
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${MENU_WIDTH}px`,
            }}
          >
            <Link
              href={`/journal-entries/${id}`}
              className="flex items-center gap-2 px-3 py-2 text-xs hover:bg-surface-muted"
              onClick={() => setIsOpen(false)}
            >
              <Eye className="w-3.5 h-3.5" /> عرض التفاصيل
            </Link>

            {status === "PENDING_REVIEW" && (
              <>
                <Link
                  href={`/journal-entries/${id}/edit`}
                  className="flex items-center gap-2 px-3 py-2 text-xs hover:bg-surface-muted text-primary"
                  onClick={() => setIsOpen(false)}
                >
                  <Edit2 className="w-3.5 h-3.5" /> تعديل
                </Link>

                <button
                  onClick={() => handle(() => postJournalEntryAction(id))}
                  className="w-full text-right flex items-center gap-2 px-3 py-2 text-xs hover:bg-emerald-50 text-emerald-700"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> ترحيل القيد
                </button>

                <button
                  onClick={() => {
                    if (!confirm("هل تريد إلغاء القيد؟")) return;
                    handle(() => cancelJournalEntryAction(id));
                  }}
                  className="w-full text-right flex items-center gap-2 px-3 py-2 text-xs hover:bg-amber-50 text-amber-700"
                >
                  <XCircle className="w-3.5 h-3.5" /> إلغاء القيد
                </button>

                <button
                  onClick={() => {
                    if (!confirm("سيتم حذف القيد نهائياً. متابعة؟")) return;
                    handle(() => deleteJournalEntryAction(id));
                  }}
                  className="w-full text-right flex items-center gap-2 px-3 py-2 text-xs hover:bg-rose-50 text-rose-700"
                >
                  <Trash2 className="w-3.5 h-3.5" /> حذف
                </button>
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}