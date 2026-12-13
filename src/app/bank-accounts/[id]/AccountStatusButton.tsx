"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Lock, Unlock } from "lucide-react";
import {
  suspendBankAccountAction,
  activateBankAccountAction,
} from "@/app/actions/bank-accounts";

export function AccountStatusButton({
  accountId,
  status,
}: {
  accountId: string;
  status: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const toggle = () => {
    startTransition(async () => {
      const action =
        status === "ACTIVE" ? suspendBankAccountAction : activateBankAccountAction;
      const r = await action(accountId);
      if (!r.ok) {
        alert(r.error);
        return;
      }
      router.refresh();
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={isPending}
      className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl border transition disabled:opacity-50 ${
        status === "ACTIVE"
          ? "text-amber-700 bg-amber-50 border-amber-200 hover:bg-amber-100"
          : "text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100"
      }`}
    >
      {status === "ACTIVE" ? (
        <>
          <Lock className="w-3.5 h-3.5" />
          {isPending ? "جاري الإيقاف..." : "إيقاف الحساب"}
        </>
      ) : (
        <>
          <Unlock className="w-3.5 h-3.5" />
          {isPending ? "جاري التفعيل..." : "تفعيل الحساب"}
        </>
      )}
    </button>
  );
}