"use client";

import Link from "next/link";
import {
  Building2, Edit, ShieldCheck, MapPin, Mail, Phone, Globe,
  Calendar, User, Hash, FileText,
} from "lucide-react";

type Props = {
  organization: any;
};

export default function OrganizationClient({ organization }: Props) {
  if (!organization) {
    return (
      <div className="p-12 text-center border border-dashed border-border rounded-2xl">
        <Building2 className="w-12 h-12 mx-auto text-content-muted mb-3" />
        <h3 className="text-sm font-bold text-content mb-1">لا توجد بيانات للمنظمة</h3>
        <p className="text-xs text-content-secondary mb-4">
          ابدأ بإضافة بيانات المنظمة
        </p>
        <Link
          href="/organization/edit"
          className="inline-flex items-center gap-2 px-4 py-2 text-primary-on text-xs font-bold rounded-xl"
          style={{ backgroundColor: "var(--theme-primary)" }}
        >
          <Edit className="w-4 h-4" /> إضافة البيانات
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="bg-surface-card rounded-2xl border border-border shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div
              className="w-16 h-16 rounded-2xl text-primary-on flex items-center justify-center flex-shrink-0 shadow-sm"
              style={{ backgroundColor: "var(--theme-primary)" }}
            >
              <Building2 className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-content">{organization.name}</h1>
              {organization.shortName && (
                <p className="text-sm text-content-secondary mt-0.5">
                  {organization.shortName}
                </p>
              )}
              {organization.description && (
                <p className="text-xs text-content-secondary mt-2 max-w-2xl leading-relaxed">
                  {organization.description}
                </p>
              )}
            </div>
          </div>

          <Link
            href="/organization/edit"
            className="flex items-center justify-center gap-2 px-5 py-2.5 text-primary-on text-xs font-bold rounded-xl shadow-sm hover:opacity-90 transition flex-shrink-0"
            style={{ backgroundColor: "var(--theme-primary)" }}
          >
            <Edit className="w-4 h-4" /> تعديل البيانات
          </Link>
        </div>
      </div>

      {/* البيانات الأساسية */}
      <div className="bg-surface-card rounded-2xl border border-border p-6 space-y-4">
        <h2 className="text-sm font-bold text-content border-b border-border pb-2">
          البيانات الأساسية
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          {organization.foundedYear && (
            <InfoCard
              icon={Calendar}
              label="سنة التأسيس"
              value={organization.foundedYear.toString()}
            />
          )}

          {organization.city && (
            <InfoCard
              icon={MapPin}
              label="المدينة"
              value={organization.city}
            />
          )}

          {organization.governorate && (
            <InfoCard
              icon={MapPin}
              label="المحافظة"
              value={organization.governorate}
            />
          )}

          {organization.address && (
            <InfoCard
              icon={MapPin}
              label="العنوان التفصيلي"
              value={organization.address}
              colSpan
            />
          )}
        </div>
      </div>

      {/* البيانات القانونية */}
      {(organization.registrationNumber || organization.taxNumber) && (
        <div className="bg-surface-card rounded-2xl border border-border p-6 space-y-4">
          <h2 className="text-sm font-bold text-content border-b border-border pb-2 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" /> البيانات القانونية
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {organization.registrationNumber && (
              <InfoCard
                icon={FileText}
                label="رقم قيد التضامن"
                value={organization.registrationNumber}
                mono
              />
            )}

            {organization.taxNumber && (
              <InfoCard
                icon={Hash}
                label="الرقم الضريبي"
                value={organization.taxNumber}
                mono
              />
            )}
          </div>
        </div>
      )}

      {/* التواصل */}
      {(organization.phone || organization.email || organization.website) && (
        <div className="bg-surface-card rounded-2xl border border-border p-6 space-y-4">
          <h2 className="text-sm font-bold text-content border-b border-border pb-2">
            التواصل
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {organization.phone && (
              <InfoCard
                icon={Phone}
                label="الهاتف"
                value={organization.phone}
                mono
              />
            )}

            {organization.email && (
              <InfoCard
                icon={Mail}
                label="البريد الإلكتروني"
                value={organization.email}
                mono
              />
            )}

            {organization.website && (
              <InfoCard
                icon={Globe}
                label="الموقع الإلكتروني"
                value={organization.website}
                mono
                colSpan
              />
            )}
          </div>
        </div>
      )}

      {/* الرسالة والرؤية */}
      {(organization.mission || organization.vision) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {organization.mission && (
            <div className="bg-surface-card rounded-2xl border border-border p-6 space-y-2">
              <h2 className="text-sm font-bold text-content flex items-center gap-2">
                <FileText className="w-4 h-4" /> الرسالة
              </h2>
              <p className="text-xs text-content-secondary leading-relaxed">
                {organization.mission}
              </p>
            </div>
          )}

          {organization.vision && (
            <div className="bg-surface-card rounded-2xl border border-border p-6 space-y-2">
              <h2 className="text-sm font-bold text-content flex items-center gap-2">
                <FileText className="w-4 h-4" /> الرؤية
              </h2>
              <p className="text-xs text-content-secondary leading-relaxed">
                {organization.vision}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ============ Subcomponent ============

function InfoCard({
  icon: Icon,
  label,
  value,
  mono,
  colSpan,
}: {
  icon: any;
  label: string;
  value: string;
  mono?: boolean;
  colSpan?: boolean;
}) {
  return (
    <div
      className={`flex items-start gap-2.5 p-3 bg-surface-muted rounded-xl border border-border ${
        colSpan ? "sm:col-span-2" : ""
      }`}
    >
      <div className="w-8 h-8 rounded-lg bg-surface-card flex items-center justify-center flex-shrink-0 border border-border">
        <Icon className="w-4 h-4 text-content-secondary" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] text-content-muted">{label}</p>
        <p
          className={`text-xs font-semibold text-content break-words ${
            mono ? "font-mono" : ""
          }`}
          dir={mono ? "ltr" : undefined}
        >
          {value}
        </p>
      </div>
    </div>
  );
}