"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function NewProjectPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: fd.get("url"), businessContext: fd.get("businessContext") || null }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Error al crear el proyecto");
      return;
    }
    const data = await res.json();
    router.push(`/projects/${data.project.id}`);
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-12">
      <Link href="/dashboard" className="text-sm text-muted hover:text-ink">← Dashboard</Link>
      <h1 className="mt-2 text-2xl font-bold">Nueva auditoría GTM</h1>
      <p className="mt-1 text-sm text-muted">Precio: <strong>USD 5</strong> · pago simulado · reporte web al terminar.</p>
      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6">
        <label className="flex flex-col gap-1 text-sm font-medium">
          URL del sitio web
          <input name="url" type="url" required placeholder="https://tinegocios.com" className="rounded-lg border border-white/20 px-3 py-2" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Contexto del negocio (opcional)
          <textarea name="businessContext" rows={4} placeholder="Qué vendes, a quién, precios aproximados, canales actuales…" className="rounded-lg border border-white/20 px-3 py-2" />
        </label>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button disabled={loading} className="rounded-full bg-gradient-to-r from-primary to-primary-600 px-4 py-2.5 font-semibold text-white shadow-[0_10px_20px_rgba(37,99,235,0.35)] hover:brightness-110 disabled:opacity-50">
          {loading ? "Creando…" : "Crear proyecto — USD 5"}
        </button>
      </form>
    </main>
  );
}
