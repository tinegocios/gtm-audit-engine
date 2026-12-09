import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser, isStaff } from "@/lib/session";
import { prisma } from "@/lib/db";
import { LogoutButton } from "@/components/logout-button";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!isStaff(user.role)) redirect("/dashboard");

  const [events, runs, users] = await Promise.all([
    prisma.auditEvent.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.analysisRun.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { project: { select: { normalizedUrl: true, status: true } }, report: { select: { status: true } } },
    }),
    prisma.user.findMany({ select: { id: true, email: true, name: true, role: true, clientId: true }, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Panel de analista</h1>
          <p className="text-sm text-muted">{user.name} · {user.role}</p>
        </div>
        <div className="flex gap-3">
          <Link href="/dashboard" className="rounded-full border border-white/20 px-4 py-2 text-sm font-medium hover:bg-surface-2">Dashboard</Link>
          <LogoutButton />
        </div>
      </div>

      <section className="mt-8">
        <h2 className="font-semibold">Análisis recientes</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-line bg-surface">
          <table className="w-full text-sm">
            <thead className="bg-bg-alt text-left text-xs uppercase text-muted">
              <tr><th className="px-4 py-2">Proyecto</th><th className="px-4 py-2">Estado run</th><th className="px-4 py-2">Reporte</th><th className="px-4 py-2">Fecha</th></tr>
            </thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <td className="px-4 py-2"><Link className="text-accent hover:underline" href={`/projects/${r.projectId}`}>{r.project.normalizedUrl}</Link></td>
                  <td className="px-4 py-2">{r.status}{r.error ? ` — ${r.error}` : ""}</td>
                  <td className="px-4 py-2">{r.report?.status ?? "—"}</td>
                  <td className="px-4 py-2 text-muted">{r.createdAt.toLocaleString("es-MX")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-semibold">Usuarios ({users.length})</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-line bg-surface">
          <table className="w-full text-sm">
            <thead className="bg-bg-alt text-left text-xs uppercase text-muted">
              <tr><th className="px-4 py-2">Email</th><th className="px-4 py-2">Nombre</th><th className="px-4 py-2">Rol</th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-line">
                  <td className="px-4 py-2">{u.email}</td>
                  <td className="px-4 py-2">{u.name}</td>
                  <td className="px-4 py-2">{u.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-semibold">Audit log</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-line bg-surface">
          <table className="w-full text-sm">
            <thead className="bg-bg-alt text-left text-xs uppercase text-muted">
              <tr><th className="px-4 py-2">Fecha</th><th className="px-4 py-2">Acción</th><th className="px-4 py-2">Entidad</th><th className="px-4 py-2">Actor</th></tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id} className="border-t border-line">
                  <td className="px-4 py-2 text-muted">{e.createdAt.toLocaleString("es-MX")}</td>
                  <td className="px-4 py-2 font-mono text-xs">{e.action}</td>
                  <td className="px-4 py-2 text-muted">{e.entityType}:{e.entityId.slice(0, 8)}</td>
                  <td className="px-4 py-2 text-muted">{e.actorUserId?.slice(0, 8) ?? "sistema"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
