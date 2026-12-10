"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function UrlAnalyzer() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo analizar el sitio");
      router.push(`/preview/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-8 w-full max-w-xl">
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3 shadow-[0_20px_50px_rgba(0,0,0,0.35)] sm:flex-row sm:items-center">
        <input
          type="text"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="tusitio.com"
          className="w-full flex-1 rounded-xl bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="shrink-0 rounded-xl bg-gradient-to-r from-primary to-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_20px_rgba(37,99,235,0.35)] hover:brightness-110 disabled:opacity-60"
        >
          {loading ? "Analizando con IA…" : "Analizar gratis"}
        </button>
      </div>
      {error && <p className="mt-3 text-center text-sm text-red-400">{error}</p>}
      <p className="mt-3 text-center text-xs text-muted">
        Vista previa inmediata con IA · Reporte completo solo con tu email · Sin registro obligatorio
      </p>
    </form>
  );
}
