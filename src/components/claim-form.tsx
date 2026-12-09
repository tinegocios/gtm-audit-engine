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
          throw new Error(pay.error ?? "No se pudo confirmar el pago");
        }
      }

      // Trigger full analysis (idempotent: returns existing run if active)
      await fetch(`/api/public/projects/${projectId}/analyze`, { method: "POST" });

      router.push(`/r/${publicToken}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-surface p-6">
      <h2 className="text-lg font-bold">Desbloquea el reporte completo</h2>
      <p className="mt-1 text-sm text-muted">
        Análisis profundo del sitio + stack de herramientas con guía de conexión. <span className="font-semibold text-ink">USD 5</span> vía Tangem (modo demo).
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
          className="rounded-full bg-gradient-to-r from-primary to-primary-600 px-6 py-3 font-semibold text-white shadow-[0_10px_20px_rgba(37,99,235,0.35)] hover:brightness-110 disabled:opacity-60"
        >
          {loading ? "Procesando pago…" : "Pagar USD 5 con Tangem"}
        </button>
        <p className="text-center text-xs text-muted">
          Sin registro obligatorio · El reporte queda en un link privado que puedes guardar o compartir.
        </p>
      </div>
    </form>
  );
}
