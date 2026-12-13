export type ThemeId =
  | "emerald"
  | "navy"
  | "burgundy"
  | "purple"
  | "teal"
  | "charcoal";

export type Theme = {
  id: ThemeId;
  nameAr: string;
  nameEn: string;
  description: string;
  preview: {
    primary: string;
    secondary: string;
    surface: string;
  };
};

export const themes: Theme[] = [
  {
    id: "emerald",
    nameAr: "الزمردي المؤسسي",
    nameEn: "Institutional Emerald",
    description: "أخضر مؤسسي مع ذهبي",
    preview: { primary: "#0f5132", secondary: "#c9a227", surface: "#f8fafc" },
  },
  {
    id: "navy",
    nameAr: "الكحلي المصرفي",
    nameEn: "Banking Navy",
    description: "أزرق مؤسسي للبنوك",
    preview: { primary: "#1e3a8a", secondary: "#d4a017", surface: "#f8fafc" },
  },
  {
    id: "burgundy",
    nameAr: "العنابي الفخم",
    nameEn: "Royal Burgundy",
    description: "أحمر داكن للأوقاف",
    preview: { primary: "#7f1d1d", secondary: "#c9a227", surface: "#fefcfc" },
  },
  {
    id: "purple",
    nameAr: "البنفسجي الملكي",
    nameEn: "Royal Purple",
    description: "بنفسجي فخم للمؤسسات",
    preview: { primary: "#5b21b6", secondary: "#c9a227", surface: "#faf9ff" },
  },
  {
    id: "teal",
    nameAr: "الفيروزي الحديث",
    nameEn: "Modern Teal",
    description: "فيروزي عصري للتقنية",
    preview: { primary: "#0f766e", secondary: "#f59e0b", surface: "#f0fdfa" },
  },
  {
    id: "charcoal",
    nameAr: "الرمادي الفاخر",
    nameEn: "Luxury Charcoal",
    description: "رمادي بسيط وأنيق",
    preview: { primary: "#1f2937", secondary: "#c9a227", surface: "#f9fafb" },
  },
];

export const DEFAULT_THEME: ThemeId = "emerald";
export const THEME_STORAGE_KEY = "rekaz-theme";