import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { bankReconciliationService } from "@/services/bank-reconciliation.service";
import {
  CheckCircle2, AlertCircle, ArrowRight, Landmark, Calendar, User,
} from "lucide-react";
import Link from "next/link";
import { ITEM_TYPE_LABELS } from "@/types/bank-reconciliation";
import PrintButton from "./PrintButton";
import {completeReconciliationAction} from "@/app/actions/bank-reconciliations";
const fmt = (n: number) =>
  Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Props = { params: Promise<{ id: string }> };

export default async function ReconciliationDetailPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;

  let rec;
  try {
    rec = await bankReconciliationService.getById(id);
    console.log(rec)
  } catch {
    notFound();
  }

  const bankItems = rec.items.filter((i) => i.side === "BANK");
  const bookItems = rec.items.filter((i) => i.side === "BOOK");

  const adjustedBank = Number(rec.adjustedBankBalance);
  const adjustedBook = Number(rec.adjustedBookBalance);
  const difference = adjustedBank - adjustedBook;
  const isBalanced = Math.abs(difference) < 0.01;

const fmt = (n: number) =>
  Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <AppLayout title={`تسوية بنكية — ${rec.account.name}`}>
    {/* ═══════════════════════════════════════════════════════ */}
{/* قسم نتيجة التسوية — مفصّل                        */}
{/* ═══════════════════════════════════════════════════════ */}

<div className="mt-6 border-2 border-gray-300 rounded-xl overflow-hidden print:break-inside-avoid">
  {/* Header */}
  <div className={`px-4 py-3 border-b-2 ${
    isBalanced
      ? "bg-emerald-50 border-emerald-400"
      : difference > 0
      ? "bg-blue-50 border-blue-400"
      : "bg-rose-50 border-rose-400"
  }`}>
     <div className="flex items-center justify-between">
      <h3 className="text-sm font-bold">نتيجة التسوية البنكية</h3>
      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
        isBalanced
          ? "bg-emerald-600 text-white"
          : difference > 0
          ? "bg-blue-600 text-white"
          : "bg-rose-600 text-white"
      }`}>
        {isBalanced ? "متوازنة" : difference > 0 ? "فائض" : "عجز"}
      </span>
    </div>
  </div>

  {/* Table */}
  <table className="w-full text-xs border-collapse">
    <tbody>
      {/* ═══════════════════════════════════════════════ */}
      {/* جانب كشف البنك                                    */}
      {/* ═══════════════════════════════════════════════ */}
      <tr className="bg-gray-200 border-b-2 border-gray-400">
        <td colSpan={3} className="px-3 py-2 font-black text-gray-800 text-sm">
          📊 جانب كشف البنك
        </td>
      </tr>

      <tr className="border-b border-gray-300 bg-gray-50">
        <td className="px-3 py-2 font-semibold text-gray-700" colSpan={2}>
          رصيد كشف البنك
        </td>
        <td className="px-3 py-2 text-left font-mono font-bold" dir="ltr">
          {fmt(Number(rec.bankClosingBalance))}
        </td>
      </tr>

      {/* عناصر جانب البنك */}
      {bankItems.length > 0 ? (
        <>
          <tr className="bg-gray-50">
            <td colSpan={3} className="px-3 py-1.5 text-[10px] font-bold text-gray-500 uppercase">
              العناصر ({bankItems.length})
            </td>
          </tr>
          {bankItems.map((it, idx) => (
            <tr key={it.id} className="border-b border-gray-200">
              <td className="px-3 py-2 text-center text-[10px] text-gray-400 w-8">
                {idx + 1}
              </td>
              <td className="px-3 py-2">
                <div className="flex items-start gap-2">
                  <span className={`font-bold text-sm ${
                    it.direction === "ADD" ? "text-emerald-700" : "text-rose-700"
                  }`}>
                    {it.direction === "ADD" ? "+" : "−"}
                  </span>
                  <div>
                    <div className="font-semibold">
                      {ITEM_TYPE_LABELS[it.type as keyof typeof ITEM_TYPE_LABELS]}
                    </div>
                    {it.description && (
                      <div className="text-[10px] text-gray-500 mt-0.5">
                        {it.description}
                      </div>
                    )}
                    {it.reference && (
                      <div className="text-[10px] text-gray-400 font-mono">
                        مرجع: {it.reference}
                      </div>
                    )}
                    {it.itemDate && (
                      <div className="text-[10px] text-gray-400">
                        تاريخ: {new Date(it.itemDate).toLocaleDateString("ar-EG")}
                      </div>
                    )}
                  </div>
                </div>
              </td>
              <td className="px-3 py-2 text-left font-mono font-bold" dir="ltr">
                {fmt(Number(it.amount))}
              </td>
            </tr>
          ))}
        </>
      ) : (
        <tr className="border-b border-gray-200">
          <td colSpan={3} className="px-3 py-2 text-center text-[11px] text-gray-400 italic">
            لا توجد عناصر في جانب البنك
          </td>
        </tr>
      )}

      <tr className="border-t-2 border-gray-500 bg-gray-100">
        <td colSpan={2} className="px-3 py-2 font-black text-gray-800">
          الرصيد المُعدّل للبنك
        </td>
        <td className="px-3 py-2 text-left font-mono font-black text-base text-blue-800" dir="ltr">
          {fmt(adjustedBank)}
        </td>
      </tr>

      {/* ═══════════════════════════════════════════════ */}
      {/* جانب الدفاتر                                      */}
      {/* ═══════════════════════════════════════════════ */}
      <tr className="bg-gray-200 border-y-2 border-gray-400">
        <td colSpan={3} className="px-3 py-2 font-black text-gray-800 text-sm">
          📚 جانب الدفاتر
        </td>
      </tr>

      <tr className="border-b border-gray-300 bg-gray-50">
        <td colSpan={2} className="px-3 py-2 font-semibold text-gray-700">
          رصيد الدفاتر
        </td>
        <td className="px-3 py-2 text-left font-mono font-bold" dir="ltr">
          {fmt(Number(rec.bookClosingBalance))}
        </td>
      </tr>

      {/* عناصر جانب الدفاتر */}
      {bookItems.length > 0 ? (
        <>
          <tr className="bg-gray-50">
            <td colSpan={3} className="px-3 py-1.5 text-[10px] font-bold text-gray-500 uppercase">
              العناصر ({bookItems.length})
            </td>
          </tr>
          {bookItems.map((it, idx) => (
            <tr key={it.id} className="border-b border-gray-200">
              <td className="px-3 py-2 text-center text-[10px] text-gray-400 w-8">
                {idx + 1}
              </td>
              <td className="px-3 py-2">
                <div className="flex items-start gap-2">
                  <span className={`font-bold text-sm ${
                    it.direction === "ADD" ? "text-emerald-700" : "text-rose-700"
                  }`}>
                    {it.direction === "ADD" ? "+" : "−"}
                  </span>
                  <div>
                    <div className="font-semibold">
                      {ITEM_TYPE_LABELS[it.type as keyof typeof ITEM_TYPE_LABELS]}
                    </div>
                    {it.description && (
                      <div className="text-[10px] text-gray-500 mt-0.5">
                        {it.description}
                      </div>
                    )}
                    {it.reference && (
                      <div className="text-[10px] text-gray-400 font-mono">
                        مرجع: {it.reference}
                      </div>
                    )}
                    {it.itemDate && (
                      <div className="text-[10px] text-gray-400">
                        تاريخ: {new Date(it.itemDate).toLocaleDateString("ar-EG")}
                      </div>
                    )}
                  </div>
                </div>
              </td>
              <td className="px-3 py-2 text-left font-mono font-bold" dir="ltr">
                {fmt(Number(it.amount))}
              </td>
            </tr>
          ))}
        </>
      ) : (
        <tr className="border-b border-gray-200">
          <td colSpan={3} className="px-3 py-2 text-center text-[11px] text-gray-400 italic">
            لا توجد عناصر في جانب الدفاتر
          </td>
        </tr>
      )}

      <tr className="border-t-2 border-gray-500 bg-gray-100">
        <td colSpan={2} className="px-3 py-2 font-black text-gray-800">
          الرصيد المُعدّل للدفاتر
        </td>
        <td className="px-3 py-2 text-left font-mono font-black text-base text-blue-800" dir="ltr">
          {fmt(adjustedBook)}
        </td>
      </tr>

      {/* ═══════════════════════════════════════════════ */}
      {/* النتيجة النهائية                                  */}
      {/* ═══════════════════════════════════════════════ */}
      <tr className={`border-t-4 ${
        isBalanced
          ? "bg-emerald-100 border-emerald-600"
          : difference > 0
          ? "bg-blue-100 border-blue-600"
          : "bg-rose-100 border-rose-600"
      }`}>
        <td className="px-3 py-3">
          <div className="flex items-center gap-2">
            {isBalanced ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-700 flex-shrink-0" />
            ) : (
              <AlertCircle className={`w-6 h-6 flex-shrink-0 ${
                difference > 0 ? "text-blue-700" : "text-rose-700"
              }`} />
            )}
            <div>
              <p className="font-black text-sm">
                {isBalanced
                  ? "متوازنة ✓"
                  : difference > 0
                  ? "فائض في البنك"
                  : "عجز في البنك"}
              </p>
              <p className="text-[10px] mt-0.5 opacity-80">
                {isBalanced
                  ? "الرصيد المُعدّل للبنك = الرصيد المُعدّل للدفاتر"
                  : difference > 0
                  ? `البنك أعلى من الدفاتر بمقدار ${fmt(difference)} ج.م`
                  : `البنك أقل من الدفاتر بمقدار ${fmt(Math.abs(difference))} ج.م`}
              </p>
            </div>
          </div>
        </td>
        <td className="px-3 py-3 text-left text-[10px] font-bold opacity-60">
          الفرق
        </td>
        <td className={`px-3 py-3 text-left font-mono font-black text-2xl  ${
          isBalanced
            ? "text-emerald-800"
            : difference > 0
            ? "text-blue-800"
            : "text-rose-800"
        }`} dir="ltr">
          {fmt(Math.abs(difference))}
        </td>
      </tr>
    </tbody>
  </table>

  {/* Explanation */}
  <div className={`px-4 py-3 text-xs border-t-2 ${
    isBalanced
      ? "bg-emerald-50 text-emerald-900 border-emerald-300"
      : difference > 0
      ? "bg-blue-50 text-blue-900 border-blue-300"
      : "bg-rose-50 text-rose-900 border-rose-300"
  }`}>
    {isBalanced ? (
      <p className="font-semibold">
        ✅ التسوية سليمة — الرصيد المُعدّل للبنك يساوي الرصيد المُعدّل للدفاتر.
      </p>
    ) : difference > 0 ? (
      <div className="space-y-1">
        <p className="font-bold">
          📊 فائض في جانب البنك بمقدار {fmt(difference)} ج.م
        </p>
        <p className="text-[11px] opacity-90">
          رصيد البنك المُعدّل أعلى من رصيد الدفاتر المُعدّل. يعني في مبالغ في البنك لم تُسجل في الدفاتر — تحتاج مراجعة:
          إيداعات لم تسجل، أخطاء بنكية، تحصيل مباشر لم يسجل، إلخ.
        </p>
      </div>
    ) : (
      <div className="space-y-1">
        <p className="font-bold">
          📊 عجز في جانب البنك بمقدار {fmt(Math.abs(difference))} ج.م
        </p>
        <p className="text-[11px] opacity-90">
          رصيد البنك المُعدّل أقل من رصيد الدفاتر المُعدّل. يعني في مبالغ في الدفاتر غير موجودة في البنك — تحتاج مراجعة:
          شيكات لم تُصرف، مصاريف بنكية لم تسجل، شيكات مرتجعة، إلخ.
        </p>
      </div>
    )}
  </div>
</div>
   </AppLayout>
  );
}