"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: fd.get("name"), email: fd.get("email"), password: fd.get("password") }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Error al registrarse");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 shadow-sm">
        <h1 className="text-2xl font-bold">Crear cuenta</h1>
        <p className="mt-1 text-sm text-muted">Regístrate para comprar tu auditoría GTM.</p>
        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Nombre
            <input name="name" required minLength={2} className="rounded-lg border border-white/20 px-3 py-2" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Email
            <input name="email" type="email" required className="rounded-lg border border-white/20 px-3 py-2" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Contraseña (mín. 8 caracteres)
            <input name="password" type="password" required minLength={8} className="rounded-lg border border-white/20 px-3 py-2" />
          </label>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button disabled={loading} className="rounded-full bg-gradient-to-r from-primary to-primary-600 px-4 py-2.5 font-semibold text-white shadow-[0_10px_20px_rgba(37,99,235,0.35)] hover:brightness-110 disabled:opacity-50">
            {loading ? "Creando…" : "Registrarse"}
          </button>
        </form>
        <p className="mt-4 text-sm text-muted">
          ¿Ya tienes cuenta? <Link href="/login" className="font-medium text-accent hover:underline">Entra</Link>
        </p>
      </div>
    </main>
  );
}
