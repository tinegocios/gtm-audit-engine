"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ProjectActions({
  projectId,
  paid,
  runStatus,
}: {
  projectId: string;
  paid: boolean;
  runStatus?: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const running = runStatus && ["queued", "fetching", "analyzing", "synthesizing"].includes(runStatus);

  async function pay() {
    setBusy(true);
    setError("");
    let res = await fetch(`/api/projects/${projectId}/payments`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      res = await fetch(`/api/payments/${data.payment.id}/confirm`, { method: "POST" });
    }
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Error en el pago simulado");
      return;
    }
    router.refresh();
  }

  async function analyze() {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/projects/${projectId}/analyze`, { method: "POST" });
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Error al iniciar análisis");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        {!paid && (
          <button onClick={pay} disabled={busy} className="rounded-full bg-gradient-to-r from-primary to-primary-600 px-5 py-2.5 font-semibold text-white shadow-[0_10px_20px_rgba(37,99,235,0.35)] hover:brightness-110 disabled:opacity-50">
            {busy ? "Procesando…" : "Pagar USD 5 (simulado)"}
          </button>
        )}
        {paid && !running && runStatus !== "completed" && (
          <button onClick={analyze} disabled={busy} className="rounded-full bg-gradient-to-r from-primary to-primary-600 px-5 py-2.5 font-semibold text-white shadow-[0_10px_20px_rgba(37,99,235,0.35)] hover:brightness-110 disabled:opacity-50">
            {busy ? "Iniciando…" : runStatus === "failed" ? "Reintentar análisis" : "Iniciar análisis"}
          </button>
        )}
        {runStatus === "completed" && (
          <a href={`/projects/${projectId}/report`} className="rounded-full bg-success px-5 py-2.5 font-semibold text-white hover:brightness-110">
            Ver reporte
          </a>
        )}
      </div>
      {running && (
        <p className="text-sm text-muted">
          Análisis en curso ({runStatus}). Esta página se actualiza al recargar.
        </p>
      )}
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}
