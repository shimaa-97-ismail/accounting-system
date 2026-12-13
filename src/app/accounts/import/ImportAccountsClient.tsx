"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Upload, Download, Loader2, CheckCircle2, AlertCircle,
  FileSpreadsheet, X, ChevronLeft,
} from "lucide-react";
import Link from "next/link";

type ImportResult = {
  ok: boolean;
  message?: string;
  error?: string;
  errors?: string[];
  created?: number;
  updated?: number;
  total?: number;
};

export default function ImportAccountsClient() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"merge" | "replace">("merge");
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (!selected.name.endsWith(".xlsx") && !selected.name.endsWith(".csv")) {
      alert("يجب اختيار ملف Excel (.xlsx) أو CSV (.csv)");
      return;
    }

    setFile(selected);
    setResult(null);
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("mode", mode);

      const res = await fetch("/api/accounts/import", {
        method: "POST",
        body: formData,
      });

      const data: ImportResult = await res.json();
      setResult(data);

      if (data.ok) {
        // ✅ نجح
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        router.refresh();
      }
    } catch (e: any) {
      setResult({ ok: false, error: e.message });
    } finally {
      setIsUploading(false);
    }
  };

  const downloadTemplate = () => {
    // ✅ تحميل قالب Excel
    const csv = `code,name,type,nature,parentCode
1,الأصول,ASSET,DEBIT,
2,الالتزامات,LIABILITY,CREDIT,
3,الأموال وحقوق الملكية,EQUITY,CREDIT,
4,الإيرادات,REVENUE,CREDIT,
5,المصروفات,EXPENSE,DEBIT,
11,الأصول المتداولة,ASSET,DEBIT,1
12,الأصول الثابتة,ASSET,DEBIT,1
1101,النقدية,ASSET,DEBIT,11
1102,البنوك,ASSET,DEBIT,11
1103,المدينون,ASSET,DEBIT,11
110101,الصندوق الرئيسي,ASSET,DEBIT,1101
110201,البنك الأهلي,ASSET,DEBIT,1102
2101,الدائنون,LIABILITY,CREDIT,21
210101,موردون,LIABILITY,CREDIT,2101
3101,الرصيد الافتتاحي,EQUITY,CREDIT,31
4101,تبرعات نقدية عامة,REVENUE,CREDIT,41
5101,رواتب وأجور,EXPENSE,DEBIT,51`;

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "chart-of-accounts-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* ============ Card 1: تعليمات ============ */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5">
        <h2 className="text-sm font-bold text-blue-900 mb-3 flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4" />
          تعليمات الاستيراد
        </h2>
        <div className="space-y-2 text-xs text-blue-800">
          <p>
            <strong>1. هيكل الملف:</strong> الملف لازم يكون فيه الأعمدة دي:
          </p>
          <div className="bg-white rounded-lg overflow-hidden border border-blue-200">
            <table className="w-full text-[11px]">
              <thead className="bg-blue-100">
                <tr>
                  <th className="px-2 py-1.5 text-right font-bold">العمود</th>
                  <th className="px-2 py-1.5 text-right font-bold">الوصف</th>
                  <th className="px-2 py-1.5 text-right font-bold">مثال</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-100">
                <tr>
                  <td className="px-2 py-1.5 font-mono font-bold">code</td>
                  <td className="px-2 py-1.5">كود الحساب (فريد)</td>
                  <td className="px-2 py-1.5 font-mono">1101</td>
                </tr>
                <tr>
                  <td className="px-2 py-1.5 font-mono font-bold">name</td>
                  <td className="px-2 py-1.5">اسم الحساب</td>
                  <td className="px-2 py-1.5">النقدية</td>
                </tr>
                <tr>
                  <td className="px-2 py-1.5 font-mono font-bold">type</td>
                  <td className="px-2 py-1.5">ASSET / LIABILITY / EQUITY / REVENUE / EXPENSE</td>
                  <td className="px-2 py-1.5 font-mono">ASSET</td>
                </tr>
                <tr>
                  <td className="px-2 py-1.5 font-mono font-bold">nature</td>
                  <td className="px-2 py-1.5">DEBIT / CREDIT</td>
                  <td className="px-2 py-1.5 font-mono">DEBIT</td>
                </tr>
                <tr>
                  <td className="px-2 py-1.5 font-mono font-bold">parentCode</td>
                  <td className="px-2 py-1.5">كود الأب (اتركه فارغ للجذور)</td>
                  <td className="px-2 py-1.5 font-mono">11</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="pt-2">
            <strong>2. الترتيب:</strong> مش مهم — النظام هيرتبهم تلقائياً من الجذور
          </p>
          <p>
            <strong>3. الوضع:</strong>
          </p>
          <ul className="list-disc pr-5 space-y-1">
            <li>
              <strong>إضافة/تحديث (merge):</strong> يضيف الجديد، ويحدّث الموجود بنفس الكود
            </li>
            <li>
              <strong>استبدال كامل (replace):</strong> يمسح كل الحسابات القديمة (⚠️ لو مفيش قيود مرتبطة)
            </li>
          </ul>
        </div>

        <button
          type="button"
          onClick={downloadTemplate}
          className="mt-3 flex items-center gap-2 px-4 py-2 bg-white border border-blue-300 text-blue-700 text-xs font-bold rounded-xl hover:bg-blue-100"
        >
          <Download className="w-3.5 h-3.5" />
          تحميل القالب (CSV)
        </button>
      </div>

      {/* ============ Card 2: رفع الملف ============ */}
      <div className="bg-surface-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-bold border-b border-border pb-2">رفع الملف</h2>

        {/* Mode */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-content-secondary">وضع الاستيراد</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode("merge")}
              className={`p-3 rounded-xl border-2 text-right transition ${
                mode === "merge"
                  ? "border-primary bg-primary-container"
                  : "border-border hover:border-primary/50"
              }`}
            >
              <p className="text-xs font-bold">إضافة/تحديث</p>
              <p className="text-[10px] text-content-secondary mt-1">
                يضيف الجديد، ويحدّث الموجود
              </p>
            </button>
            <button
              type="button"
              onClick={() => setMode("replace")}
              className={`p-3 rounded-xl border-2 text-right transition ${
                mode === "replace"
                  ? "border-rose-500 bg-rose-50"
                  : "border-border hover:border-rose-300"
              }`}
            >
              <p className="text-xs font-bold text-rose-700">استبدال كامل</p>
              <p className="text-[10px] text-content-secondary mt-1">
                ⚠️ يمسح كل الحسابات القديمة
              </p>
            </button>
          </div>
        </div>

        {/* File input */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-content-secondary">الملف</label>
          <label className="flex items-center justify-center gap-2 p-6 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary transition">
            {file ? (
              <>
                <FileSpreadsheet className="w-6 h-6 text-primary" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold truncate">{file.name}</p>
                  <p className="text-[10px] text-content-muted">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="p-1.5 hover:bg-rose-50 rounded-lg text-danger"
                >
                  <X className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <Upload className="w-6 h-6 text-content-muted" />
                <span className="text-xs font-bold text-content-secondary">
                  اضغط لاختيار ملف Excel (.xlsx) أو CSV (.csv)
                </span>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".xlsx,.csv"
              onChange={handleFileSelect}
            />
          </label>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2">
          <Link
            href="/accounts"
            className="px-4 py-2.5 text-sm font-semibold text-content-secondary hover:bg-surface-muted rounded-xl"
          >
            إلغاء
          </Link>
          <button
            type="button"
            onClick={handleUpload}
            disabled={!file || isUploading}
            className="flex items-center gap-2 px-5 py-2.5 text-primary-on text-sm font-bold rounded-xl shadow disabled:opacity-50"
            style={{ backgroundColor: "var(--theme-primary)" }}
          >
            {isUploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            {isUploading ? "جاري الاستيراد..." : "استيراد"}
          </button>
        </div>

        {/* Result */}
        {result && (
          <div
            className={`p-4 rounded-xl border ${
              result.ok
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-rose-50 border-rose-200 text-rose-900"
            }`}
          >
            {result.ok ? (
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-bold">{result.message}</p>
                  <p className="text-xs mt-1">
                    إجمالي: {result.total} — جديد: {result.created} — محدّث: {result.updated}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold">{result.error}</p>
                  {result.errors && result.errors.length > 0 && (
                    <ul className="mt-2 list-disc pr-5 text-xs space-y-0.5 max-h-60 overflow-y-auto">
                      {result.errors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}