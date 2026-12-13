import { AppLayout } from "@/components/layout/AppLayout";
import { fixedAssetService } from "@/services/fixed-asset.service";
import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight, Building2, Calendar, User, FolderKanban,
  TrendingDown, Hash, FileText,
} from "lucide-react";
import { ASSET_STATUS_LABELS, DEPRECIATION_METHOD_LABELS } from "@/types/fixed-assets";
import AssetActions from "./AssetActions";

const fmt = (n: number) =>
  Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Props = { params: Promise<{ id: string }> };

export default async function FixedAssetDetailPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;

  let asset;
  try {
    asset = await fixedAssetService.getById(id);
  } catch {
    notFound();
  }

  const cost = Number(asset.purchaseCost);
  const accumulated = Number(asset.accumulatedDepreciation);
  const salvage = Number(asset.salvageValue);
  const bookValue = cost - accumulated;
  const depreciableBase = cost - salvage;
  const depreciationPercent =
    depreciableBase > 0 ? (accumulated / depreciableBase) * 100 : 0;

  return (
    <AppLayout title="تفاصيل الأصل">
      <div className="space-y-5 max-w-5xl">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-content">{asset.name}</h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  asset.status === "ACTIVE"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : asset.status === "FULLY_DEPRECIATED"
                    ? "bg-gray-100 text-gray-700 border-gray-200"
                    : asset.status === "DISPOSED"
                    ? "bg-rose-50 text-rose-800 border-rose-200"
                    : "bg-amber-50 text-amber-800 border-amber-200"
                }`}
              >
                {ASSET_STATUS_LABELS[asset.status as keyof typeof ASSET_STATUS_LABELS]}
              </span>
              <span className="px-2 py-0.5 rounded text-xs font-mono bg-surface-muted text-content-secondary border border-border">
                {asset.code}
              </span>
            </div>
            {asset.category && (
              <p className="text-xs text-content-secondary mt-1">
                الفئة: <span className="font-semibold text-content">{asset.category}</span>
              </p>
            )}
          </div>

          <AssetActions id={asset.id} status={asset.status} />
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            label="التكلفة الأصلية"
            value={fmt(cost)}
            subtitle="ج.م"
            icon={<Building2 />}
          />
          <KPICard
            label="مجمع الإهلاك"
            value={fmt(accumulated)}
            subtitle="ج.م"
            icon={<TrendingDown />}
            color="rose"
          />
          <KPICard
            label="القيمة الدفترية"
            value={fmt(bookValue)}
            subtitle="ج.م"
            icon={<Hash />}
            color="emerald"
          />
          <KPICard
            label="نسبة الإهلاك"
            value={`${depreciationPercent.toFixed(1)}%`}
            subtitle={asset.status === "FULLY_DEPRECIATED" ? "مكتمل" : "من الأساس"}
            icon={<Calendar />}
            color="blue"
          />
        </div>

        {/* Progress bar */}
        <div className="bg-surface-card rounded-2xl border border-border p-5">
          <div className="flex justify-between text-xs mb-2">
            <span className="font-semibold text-content-secondary">تقدم الإهلاك</span>
            <span className="font-bold text-content">{depreciationPercent.toFixed(1)}%</span>
          </div>
          <div className="w-full h-2.5 bg-surface-muted rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.min(depreciationPercent, 100)}%`,
                backgroundColor: "var(--theme-primary)",
              }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-content-muted mt-1.5">
            <span>قيمة الإنقاذ: {fmt(salvage)} ج.م</span>
            <span>الأساس القابل للإهلاك: {fmt(depreciableBase)} ج.م</span>
          </div>
        </div>

        {/* Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* بيانات الشراء */}
          <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-3">
            <h2 className="text-sm font-bold text-content border-b border-border pb-2">
              بيانات الشراء
            </h2>
            <InfoRow label="تاريخ الشراء" value={new Date(asset.purchaseDate).toLocaleDateString("ar-EG")} />
            <InfoRow label="رقم الفاتورة" value={asset.purchaseInvoiceNo ?? "—"} />
            <InfoRow label="المشروع" value={asset.project?.name ?? "بدون مشروع"} />
            <InfoRow
              label="أضيف بواسطة"
              value={asset.createdBy?.name ?? "—"}
            />
          </div>

          {/* بيانات الإهلاك */}
          <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-3">
            <h2 className="text-sm font-bold text-content border-b border-border pb-2">
              إعدادات الإهلاك
            </h2>
            <InfoRow
              label="طريقة الإهلاك"
              value={DEPRECIATION_METHOD_LABELS[asset.depreciationMethod as keyof typeof DEPRECIATION_METHOD_LABELS]}
            />
            <InfoRow label="العمر الإنتاجي" value={`${asset.usefulLifeMonths} شهر`} />
            <InfoRow
              label="بداية الإهلاك"
              value={new Date(asset.depreciationStartDate).toLocaleDateString("ar-EG")}
            />
            <InfoRow
              label="آخر إهلاك"
              value={asset.lastDepreciationDate ? new Date(asset.lastDepreciationDate).toLocaleDateString("ar-EG") : "لم يبدأ"}
            />
            {asset.decliningRate && (
              <InfoRow label="نسبة الإهلاك السنوية" value={`${asset.decliningRate}%`} />
            )}
          </div>
        </div>

        {/* الحسابات المحاسبية */}
        <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-3">
          <h2 className="text-sm font-bold text-content border-b border-border pb-2">
            الحسابات المحاسبية
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <AccountLink label="حساب الأصل" account={asset.assetAccount} />
            <AccountLink label="حساب مصروف الإهلاك" account={asset.depreciationExpenseAccount} />
            <AccountLink label="حساب مجمع الإهلاك" account={asset.accumulatedDepreciationAccount} />
          </div>
        </div>

        {/* Depreciation History */}
        <div className="bg-surface-card rounded-2xl border border-border overflow-hidden">
          <div className="px-5 py-3 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-bold text-content">سجل الإهلاك</h2>
            <span className="text-xs text-content-muted">
              {asset.depreciations?.length ?? 0} قسط
            </span>
          </div>

          {!asset.depreciations || asset.depreciations.length === 0 ? (
            <p className="p-8 text-center text-xs text-content-muted">
              لم يتم تشغيل الإهلاك بعد.{" "}
              <Link href="/fixed-assets/depreciation" className="text-primary hover:underline">
                اذهب لصفحة التشغيل
              </Link>
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-surface-muted text-[11px] text-content-secondary">
                  <tr>
                    <th className="px-3 py-2 text-right">الفترة</th>
                    <th className="px-3 py-2 text-right">قيمة بداية</th>
                    <th className="px-3 py-2 text-right">القسط</th>
                    <th className="px-3 py-2 text-right">مجمع بعد</th>
                    <th className="px-3 py-2 text-right">قيمة نهاية</th>
                    <th className="px-3 py-2 text-center">القيد</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {asset.depreciations.map((dep: any) => (
                    <tr key={dep.id} className="hover:bg-surface-muted/30">
                      <td className="px-3 py-2 font-semibold">
                        {dep.periodMonth}/{dep.periodYear}
                      </td>
                      <td className="px-3 py-2 font-mono text-left" dir="ltr">
                        {fmt(Number(dep.openingBookValue))}
                      </td>
                      <td className="px-3 py-2 font-mono text-left font-bold text-rose-700" dir="ltr">
                        {fmt(Number(dep.depreciationAmount))}
                      </td>
                      <td className="px-3 py-2 font-mono text-left text-amber-700" dir="ltr">
                        {fmt(Number(dep.accumulatedAfter))}
                      </td>
                      <td className="px-3 py-2 font-mono text-left text-emerald-700" dir="ltr">
                        {fmt(Number(dep.closingBookValue))}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {dep.journalEntryId ? (
                          <Link
                            href={`/journal-entries/${dep.journalEntryId}`}
                            className="text-[11px] font-bold text-primary hover:underline"
                          >
                            عرض
                          </Link>
                        ) : (
                          <span className="text-content-muted">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-surface-muted/50 font-bold text-xs">
                  <tr>
                    <td colSpan={2} className="px-3 py-2 text-right">الإجمالي</td>
                    <td className="px-3 py-2 font-mono text-left text-rose-700" dir="ltr">
                      {fmt(
                        asset.depreciations.reduce(
                          (s: number, d: any) => s + Number(d.depreciationAmount),
                          0
                        )
                      )}
                    </td>
                    <td colSpan={3}></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}

// ============ Helper Components ============

function KPICard({
  label, value, subtitle, icon, color = "default",
}: {
  label: string;
  value: string;
  subtitle?: string;
  icon: React.ReactNode;
  color?: "default" | "rose" | "emerald" | "blue";
}) {
  const colorClasses = {
    default: "text-content",
    rose: "text-rose-700",
    emerald: "text-emerald-700",
    blue: "text-blue-700",
  };

  return (
    <div className="bg-surface-card p-5 rounded-2xl border border-border shadow-sm">
      <div className="flex items-start justify-between mb-2">
        <span className="text-xs font-semibold text-content-secondary">{label}</span>
        <span className="w-4 h-4 text-content-muted [&>svg]:w-4 [&>svg]:h-4">{icon}</span>
      </div>
      <div className={`text-2xl font-black number ${colorClasses[color]}`}>
        {value}{" "}
        {subtitle && <span className="text-xs font-normal text-content-muted">{subtitle}</span>}
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-xs">
      <span className="text-content-secondary">{label}</span>
      <span className="font-semibold text-content">{value}</span>
    </div>
  );
}

function AccountLink({
  label, account,
}: {
  label: string;
  account?: { code: string; name: string } | null;
}) {
  return (
    <div className="bg-surface-muted rounded-xl p-3 border border-border">
      <p className="text-[10px] text-content-muted mb-1">{label}</p>
      {account ? (
        <p className="text-xs font-semibold text-content">
          <span className="font-mono text-[10px] text-content-muted ml-1">{account.code}</span>
          {account.name}
        </p>
      ) : (
        <p className="text-xs text-content-muted">—</p>
      )}
    </div>
  );
}