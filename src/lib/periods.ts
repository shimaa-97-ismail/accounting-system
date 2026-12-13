// src/lib/periods.ts

export type PeriodType =
  | "YEAR" | "H1" | "H2" | "Q1" | "Q2" | "Q3" | "Q4"
  | "M1" | "M2" | "M3" | "M4" | "M5" | "M6"
  | "M7" | "M8" | "M9" | "M10" | "M11" | "M12";

export type PeriodInput = {
  fiscalYear: number;
  periodType: PeriodType;
};

export type PeriodRange = {
  from: Date;
  to: Date;
  label: string;
  fiscalYear: number;
  periodType: PeriodType;
};

function endOfDay(d: Date): Date {
  const r = new Date(d);
  r.setHours(23, 59, 59, 999);
  return r;
}

const ARABIC_MONTHS = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
];

export function getPeriodRange(input: PeriodInput): PeriodRange {
  const { fiscalYear: fy, periodType } = input;
  const yearLabel = `${fy}/${fy + 1}`;

  // ============ الشهور ============
  if (periodType.startsWith("M")) {
    const monthNum = parseInt(periodType.slice(1), 10); // 1..12
    // M1 = يوليو (month index 6), M7 = يناير (month index 0)
    const calendarMonthIndex = (6 + monthNum - 1) % 12;
    const calendarYear = monthNum <= 6 ? fy : fy + 1;

    const start = new Date(calendarYear, calendarMonthIndex, 1);
    const end = endOfDay(new Date(calendarYear, calendarMonthIndex + 1, 0));

    return {
      from: start,
      to: end,
      label: `شهر ${ARABIC_MONTHS[calendarMonthIndex]} ${calendarYear}`,
      fiscalYear: fy,
      periodType,
    };
  }

  switch (periodType) {
    case "YEAR":
      return {
        from: new Date(fy, 6, 1),
        to: endOfDay(new Date(fy + 1, 5, 30)),
        label: `السنة المالية ${yearLabel}`,
        fiscalYear: fy, periodType,
      };
    case "H1":
      return {
        from: new Date(fy, 6, 1),
        to: endOfDay(new Date(fy, 11, 31)),
        label: `النصف الأول ${yearLabel}`,
        fiscalYear: fy, periodType,
      };
    case "H2":
      return {
        from: new Date(fy + 1, 0, 1),
        to: endOfDay(new Date(fy + 1, 5, 30)),
        label: `النصف الثاني ${yearLabel}`,
        fiscalYear: fy, periodType,
      };
    case "Q1":
      return {
        from: new Date(fy, 6, 1),
        to: endOfDay(new Date(fy, 8, 30)),
        label: `الربع الأول ${yearLabel}`,
        fiscalYear: fy, periodType,
      };
    case "Q2":
      return {
        from: new Date(fy, 9, 1),
        to: endOfDay(new Date(fy, 11, 31)),
        label: `الربع الثاني ${yearLabel}`,
        fiscalYear: fy, periodType,
      };
    case "Q3":
      return {
        from: new Date(fy + 1, 0, 1),
        to: endOfDay(new Date(fy + 1, 2, 31)),
        label: `الربع الثالث ${yearLabel}`,
        fiscalYear: fy, periodType,
      };
    case "Q4":
      return {
        from: new Date(fy + 1, 3, 1),
        to: endOfDay(new Date(fy + 1, 5, 30)),
        label: `الربع الرابع ${yearLabel}`,
        fiscalYear: fy, periodType,
      };
  }
}

export const PERIOD_LABELS: Record<PeriodType, string> = {
  YEAR: "السنة الكاملة",
  H1: "النصف الأول",
  H2: "النصف الثاني",
  Q1: "الربع الأول",
  Q2: "الربع الثاني",
  Q3: "الربع الثالث",
  Q4: "الربع الرابع",
  M1: "يوليو",
  M2: "أغسطس",
  M3: "سبتمبر",
  M4: "أكتوبر",
  M5: "نوفمبر",
  M6: "ديسمبر",
  M7: "يناير",
  M8: "فبراير",
  M9: "مارس",
  M10: "أبريل",
  M11: "مايو",
  M12: "يونيو",
};

/** مجموعات الفترات للاختيار */
export const PERIOD_GROUPS: { label: string; periods: PeriodType[] }[] = [
  { label: "سنوي", periods: ["YEAR"] },
  { label: "نصف سنوي", periods: ["H1", "H2"] },
  { label: "ربع سنوي", periods: ["Q1", "Q2", "Q3", "Q4"] },
  {
    label: "شهري",
    periods: ["M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8", "M9", "M10", "M11", "M12"],
  },
];

/** قائمة مسطحة لكل الفترات — للاستخدام في select عادي */
export const ALL_PERIODS: PeriodType[] = [
  "YEAR", "H1", "H2",
  "Q1", "Q2", "Q3", "Q4",
  "M1", "M2", "M3", "M4", "M5", "M6",
  "M7", "M8", "M9", "M10", "M11", "M12",
];