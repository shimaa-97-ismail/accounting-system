const MAP = {
  PENDING_REVIEW: { label: "قيد المراجعة", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  POSTED:         { label: "مرحّل",         cls: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  CANCELLED:      { label: "ملغى",          cls: "bg-rose-50 text-rose-800 border-rose-200" },
} as const;

export function StatusBadge({ status }: { status: keyof typeof MAP }) {
  const { label, cls } = MAP[status];
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${cls}`}>
      ● {label}
    </span>
  );
}

export function DocumentTypeBadge({ type }: { type?: string | null }) {
  if (!type) return <span className="text-content-muted text-xs">—</span>;
  const labels: Record<string, string> = {
    INVOICE: "فاتورة",
    RECEIPT: "إيصال",
    CONTRACT: "عقد",
    BANK_STATEMENT: "كشف بنكي",
    OTHER: "أخرى",
  };
  return (
    <span className="px-2 py-0.5 rounded bg-surface-muted text-content-secondary text-[11px] font-semibold">
      {labels[type] ?? type}
    </span>
  );
}