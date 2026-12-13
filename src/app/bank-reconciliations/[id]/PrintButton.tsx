"use client";
import { Printer } from "lucide-react";

export default function PrintButton() {
  return (
    <button onClick={() => window.print()}
      className="flex items-center gap-2 px-4 py-2 bg-surface-card border border-border text-xs font-bold rounded-xl hover:bg-surface-muted">
      <Printer className="w-3.5 h-3.5" /> طباعة
    </button>
  );
}