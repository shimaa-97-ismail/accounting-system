"use client";

import { useTheme } from "./ThemeProvider";
import { themes } from "@/lib/themes";
import { cn } from "@/lib/utils";

export function ThemeSwitcher({
  variant = "grid",
}: {
  variant?: "grid" | "compact";
}) {
  const { theme, setTheme } = useTheme();

  if (variant === "compact") {
    return (
      <div className="flex items-center gap-2 flex-wrap justify-center">
        {themes.map((t) => (
          <button
            key={t.id}
            onClick={() => setTheme(t.id)}
            title={t.nameAr}
            aria-label={t.nameAr}
            className={cn(
              "w-9 h-9 rounded-full border-2 transition-all hover:scale-110 relative",
              theme === t.id
                ? "border-content ring-2 ring-offset-2"
                : "border-border"
            )}
            style={{
              backgroundColor: t.preview.primary,
              boxShadow:
                theme === t.id
                  ? `0 0 0 2px var(--theme-surface-card), 0 0 0 4px ${t.preview.primary}`
                  : undefined,
            }}
          >
            {theme === t.id && (
              <span
                className="absolute inset-0 flex items-center justify-center text-white text-sm font-bold"
                style={{ textShadow: "0 1px 2px rgba(0,0,0,0.3)" }}
              >
                ✓
              </span>
            )}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
      {themes.map((t) => (
        <button
          key={t.id}
          onClick={() => setTheme(t.id)}
          className={cn(
            "p-3 rounded-lg border-2 text-right transition-all hover:shadow-md",
            theme === t.id
              ? "border-primary ring-2 ring-primary/20"
              : "border-border hover:border-border-strong"
          )}
          style={{ backgroundColor: t.preview.surface }}
        >
          <div className="flex items-center gap-2 mb-2">
            <div className="flex -space-x-1 space-x-reverse">
              <div
                className="w-5 h-5 rounded-full border-2 border-white shadow-sm"
                style={{ backgroundColor: t.preview.primary }}
              />
              <div
                className="w-5 h-5 rounded-full border-2 border-white shadow-sm"
                style={{ backgroundColor: t.preview.secondary }}
              />
            </div>
            {theme === t.id && (
              <span
                className="text-xs font-bold"
                style={{ color: t.preview.primary }}
              >
                ✓
              </span>
            )}
          </div>
          <p
            className="text-xs font-semibold"
            style={{ color: "#0f172a" }}
          >
            {t.nameAr}
          </p>
          <p
            className="text-[10px] mt-0.5"
            style={{ color: "#64748b" }}
          >
            {t.description}
          </p>
        </button>
      ))}
    </div>
  );
}