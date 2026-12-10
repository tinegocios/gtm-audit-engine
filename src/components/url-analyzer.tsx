"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const LOADING_STEPS = [
  "Leyendo tu sitio…",
  "Extrayendo contenido y señales…",
  "Sintetizando diagnóstico con IA…",
  "Preparando tu vista previa…",
];

export function UrlAnalyzer() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!loading) return;
    const i = setInterval(() => setStep((s) => Math.min(s + 1, LOADING_STEPS.length - 1)), 6000);
    return () => clearInterval(i);
  }, [loading]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStep(0);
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
          disabled={loading}
          className="w-full flex-1 rounded-xl bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={loading}
          className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_20px_rgba(37,99,235,0.35)] hover:brightness-110 disabled:opacity-80"
        >
          {loading ? (
            <>
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
                <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
              Analizando…
            </>
          ) : (
            "Analizar gratis"
          )}
        </button>
      </div>

      {loading && (
        <div className="mt-4 rounded-2xl border border-accent/20 bg-accent/5 p-4">
          <div className="flex items-center gap-3">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent" />
            </span>
            <p className="text-sm font-medium text-ink">{LOADING_STEPS[step]}</p>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary via-accent to-primary"
              style={{
                // nunca llega a 100%: cada etapa avanza suave hasta ~92% y espera la respuesta real
                width: `${Math.min(92, ((step + 0.85) / LOADING_STEPS.length) * 100)}%`,
                transition: "width 1.4s ease",
                backgroundSize: "200% 100%",
                animation: "shimmer-bar 2s linear infinite",
              }}
            />
          </div>
          <p className="mt-2 text-xs text-muted">
            La IA está leyendo tu sitio en vivo — esto toma unos 30 segundos.
          </p>
        </div>
      )}

      {error && <p className="mt-3 text-center text-sm text-red-400">{error}</p>}
      <p className="mt-3 text-center text-xs text-muted">
        Vista previa inmediata con IA · Reporte completo solo con tu email · Sin registro obligatorio
      </p>
    </form>
  );
}
