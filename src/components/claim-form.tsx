"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ClaimForm({ previewId }: { previewId: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const claimRes = await fetch(`/api/previews/${previewId}/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const claim = await claimRes.json();
      if (!claimRes.ok) throw new Error(claim.error ?? "No se pudo continuar");

      const { projectId, publicToken, paymentId, alreadyPaid } = claim;

      if (!alreadyPaid && paymentId) {
        const payRes = await fetch(`/api/public/payments/${paymentId}/confirm`, { method: "POST" });
        if (!payRes.ok) {
          const pay = await payRes.json();
          throw new Error(pay.error ?? "No se pudo habilitar el reporte");
        }
      }

      // Trigger full analysis (idempotent: returns existing run if active)
      const analysisRes = await fetch(`/api/public/projects/${projectId}/analyze`, { method: "POST" });
      if (!analysisRes.ok) {
        const analysis = await analysisRes.json();
        throw new Error(analysis.error ?? "No se pudo iniciar el análisis");
      }

      router.push(`/r/${publicToken}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="relative rounded-2xl border border-accent/25 bg-surface p-6">
      <div className="absolute -top-7 left-1/2 -translate-x-1/2">
        <div className="animate-glow flex h-14 w-14 animate-float items-center justify-center rounded-2xl border border-accent/30 bg-gradient-to-br from-primary to-accent shadow-[0_10px_30px_rgba(56,189,248,0.35)]">
          <svg viewBox="0 0 24 24" className="h-7 w-7 text-white" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="4" width="20" height="16" rx="3" />
            <path d="m2 7 10 6 10-6" />
          </svg>
        </div>
      </div>
      <h2 className="mt-3 text-center text-lg font-bold">Desbloquea el reporte completo</h2>
      <p className="mt-1 text-center text-sm text-muted">
        Análisis profundo del sitio + stack de herramientas con guía de conexión. Ingresa tu correo para generar el reporte y abrir su enlace. Sin cobro en esta demo.
      </p>
      <div className="mt-4 flex flex-col gap-3">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@empresa.com"
          className="w-full rounded-xl border border-line bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
        />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="animate-glow group flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-primary to-primary-600 px-6 py-3 font-semibold text-white shadow-[0_10px_20px_rgba(37,99,235,0.35)] transition-transform hover:scale-[1.02] hover:brightness-110 disabled:opacity-60"
        >
          {loading ? (
            <>
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
                <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
              Generando tu reporte…
            </>
          ) : (
            <>
              Quiero mi reporte completo
              <svg viewBox="0 0 24 24" className="h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </>
          )}
        </button>
        <p className="text-center text-xs text-muted">
          Sin registro obligatorio · El reporte queda en un link privado que puedes guardar o compartir.
        </p>
      </div>
    </form>
  );
}
