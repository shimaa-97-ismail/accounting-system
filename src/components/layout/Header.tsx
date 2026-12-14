"use client";

import { Bell, Search, HelpCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { getCurrentFiscalYear } from "@/lib/fiscal-year";

export function Header({ title }: { title: string }) {
  const [fiscalYear, setFiscalYear] = useState<number | null>(null);

   useEffect(() => {
    setFiscalYear(getCurrentFiscalYear());
  }, []);

  return (
    <header className="bg-surface-card border-b border-border px-6 py-3 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-4 min-w-0">
        <h1 className="text-lg font-bold text-content truncate">{title}</h1>

        {/* Fiscal year badge */}
      {fiscalYear !== null && (
          <div
            className="hidden md:flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full font-semibold border"
            style={{
              backgroundColor: "var(--theme-primary-container)",
              color: "var(--theme-primary)",
              borderColor: "var(--theme-border)",
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            السنة المالية {fiscalYear}/{fiscalYear + 1}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Search */}
        <div className="relative hidden md:block">
          <input
            type="text"
            placeholder="بحث في القيود، كود الحساب..."
            className="w-72 pr-9 pl-3 py-2 bg-surface-muted border border-border rounded-lg text-xs text-content placeholder:text-content-muted focus:outline-none focus:border-primary focus:bg-surface-card transition"
          />
          <Search className="w-3.5 h-3.5 absolute top-2.5 right-3 text-content-muted" />
          {/* <kbd className="absolute top-2 left-2 text-[9px] px-1.5 py-0.5 rounded border border-border bg-surface-card text-content-muted font-mono">
            Ctrl K
          </kbd> */}
        </div>


      </div>
    </header>
  );
}