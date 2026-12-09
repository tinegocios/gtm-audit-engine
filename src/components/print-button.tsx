"use client";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="rounded-full border border-white/20 px-4 py-2 text-sm font-medium text-ink hover:bg-surface-2"
    >
      Imprimir / PDF
    </button>
  );
}
