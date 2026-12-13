import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Plus, Box } from "lucide-react";
import { fixedAssetService } from "@/services/fixed-asset.service";
import { ASSET_STATUS_LABELS } from "@/types/fixed-assets";

const fmt = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2 });

export default async function FixedAssetsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const assets = await fixedAssetService.list();

  return (
    <AppLayout title="الأصول الثابتة">
      <div className="space-y-5">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-content">الأصول الثابتة</h1>
            <p className="text-xs text-content-secondary mt-1">{assets.length} أصل</p>
          </div>
          <Link href="/fixed-assets/new"
            className="flex items-center gap-2 px-4 py-2.5 text-primary-on text-xs font-bold rounded-xl shadow"
            style={{ backgroundColor: "var(--theme-primary)" }}>
            <Plus className="w-4 h-4" /> أصل جديد
          </Link>
        </div>

        {assets.length === 0 ? (
          <div className="bg-surface-card border border-dashed border-border rounded-2xl p-12 text-center">
            <Box className="w-12 h-12 mx-auto text-content-muted mb-3" />
            <h3 className="text-sm font-bold">لا توجد أصول بعد</h3>
            <p className="text-xs text-content-secondary mt-1">
              ابدأ بإضافة أول أصل ثابت
            </p>
          </div>
        ) : (
          <div className="bg-surface-card border border-border rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-surface-muted text-xs text-content-secondary">
                <tr>
                  <th className="px-4 py-3 text-right">الكود</th>
                  <th className="px-4 py-3 text-right">الاسم</th>
                  <th className="px-4 py-3 text-right">التكلفة</th>
                  <th className="px-4 py-3 text-right">مجمع الإهلاك</th>
                  <th className="px-4 py-3 text-right">القيمة الدفترية</th>
                  <th className="px-4 py-3 text-right">الحالة</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {assets.map((a) => {
                  const cost = Number(a.purchaseCost);
                  const accum = Number(a.accumulatedDepreciation);
                  const bookValue = cost - accum;
                  return (
                    <tr key={a.id} className="hover:bg-surface-muted/40">
                      <td className="px-4 py-3 font-mono text-xs">{a.code}</td>
                      <td className="px-4 py-3 text-xs font-semibold">{a.name}</td>
                      <td className="px-4 py-3 text-xs font-mono text-right">{fmt(cost)}</td>
                      <td className="px-4 py-3 text-xs font-mono text-right text-rose-700" dir="ltr">{fmt(accum)}</td>
                      <td className="px-4 py-3 text-xs font-mono text-right font-bold text-emerald-700" dir="ltr">{fmt(bookValue)}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          a.status === "ACTIVE" ? "bg-emerald-50 text-emerald-800 border-emerald-200" :
                          a.status === "FULLY_DEPRECIATED" ? "bg-gray-100 text-gray-700 border-gray-200" :
                          a.status === "DISPOSED" ? "bg-rose-50 text-rose-800 border-rose-200" :
                          "bg-amber-50 text-amber-800 border-amber-200"
                        }`}>
                          {ASSET_STATUS_LABELS[a.status as keyof typeof ASSET_STATUS_LABELS]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Link href={`/fixed-assets/${a.id}`}
                          className="text-xs font-bold text-primary hover:underline">
                          عرض
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}