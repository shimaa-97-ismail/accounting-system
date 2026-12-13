"use client";

import { PERIOD_LABELS, PERIOD_GROUPS, type PeriodType } from "@/lib/periods";

type Props = {
  value: PeriodType;
  onChange: (value: PeriodType) => void;
  /** label بديل (افتراضي: "الفترة") */
  label?: string;
  className?: string;
};

export function PeriodSelector({
  value,
  onChange,
  label = "الفترة",
  className = "",
}: Props) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label className="font-bold text-content-secondary text-xs">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as PeriodType)}
        className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl text-xs focus:outline-none focus:border-primary"
      >
        {PERIOD_GROUPS.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.periods.map((pt) => (
              <option key={pt} value={pt}>
                {PERIOD_LABELS[pt]}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}