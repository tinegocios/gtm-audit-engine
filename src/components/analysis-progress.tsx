"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const STEPS = [
  { key: "fetching", label: "Leyendo tu sitio", desc: "Descargando y extrayendo contenido de las páginas públicas" },
  { key: "analyzing", label: "Analizando producto y marca", desc: "Detectando propuesta de valor, CTAs, señales de conversión y riesgos" },
  { key: "synthesizing", label: "Generando estrategia con IA", desc: "Sintetizando diagnóstico, canales, stack de herramientas y plan de acción" },
] as const;

const ORDER = ["queued", "fetching", "analyzing", "synthesizing", "completed"];

export function AnalysisProgress({ token, initialStatus }: { token: string; initialStatus: string }) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/public/${token}/status`);
        if (!res.ok) return;
        const data = await res.json();
        const runStatus = data.project?.runStatus ?? "queued";
        setStatus(runStatus);
        if (data.project?.runError) setError(data.project.runError);
        if (data.project?.reportReady || runStatus === "failed") {
          clearInterval(interval);
          if (data.project?.reportReady) router.refresh();
        }
      } catch {
        // network hiccup — keep polling
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [token, router]);

  const currentIdx = Math.max(0, ORDER.indexOf(status as (typeof ORDER)[number]));
  const failed = status === "failed";

  return (
    <div className="mt-10 w-full max-w-md">
      <div className="flex flex-col gap-0">
        {STEPS.map((step, i) => {
          const stepIdx = ORDER.indexOf(step.key);
          const done = !failed && currentIdx > stepIdx;
          const active = !failed && currentIdx === stepIdx;
          const pending = currentIdx < stepIdx || failed;
          return (
            <div key={step.key} className="flex gap-4">
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-sm font-bold transition-all ${
                    done
                      ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-300"
                      : active
                        ? "border-accent/50 bg-accent/15 text-accent"
                        : "border-line bg-surface text-muted"
                  } ${active ? "animate-pulse" : ""}`}
                >
                  {done ? "✓" : i + 1}
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={`my-1 h-8 w-px transition-colors ${done ? "bg-emerald-400/40" : "bg-line"}`}
                  />
                )}
              </div>
              <div className={`pb-6 pt-1.5 ${pending ? "opacity-40" : ""}`}>
                <p className={`text-sm font-semibold ${active ? "text-ink" : done ? "text-emerald-300" : "text-muted"}`}>
                  {step.label}
                  {active && <span className="ml-2 inline-block h-1.5 w-1.5 animate-ping rounded-full bg-accent align-middle" />}
                </p>
                <p className="mt-0.5 text-xs text-muted">{step.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
      {failed && (
        <p className="mt-2 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-300">
          {error ?? "Ocurrió un error durante el análisis. Intenta de nuevo con otra URL."}
        </p>
      )}
    </div>
  );
}
