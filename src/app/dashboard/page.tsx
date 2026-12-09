import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser, isStaff } from "@/lib/session";
import { prisma } from "@/lib/db";
import { LogoutButton } from "@/components/logout-button";

const STATUS_LABELS: Record<string, string> = {
  draft: "Borrador",
  paid: "Pagado",
  analyzing: "Analizando",
  completed: "Completado",
  failed: "Falló",
};

const RUN_STATUS_LABELS: Record<string, string> = {
  queued: "En cola",
  fetching: "Capturando sitio",
  analyzing: "Analizando",
  synthesizing: "Generando reporte",
  completed: "Completado",
  failed: "Falló",
};

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const projects = await prisma.project.findMany({
    where: isStaff(user.role) ? {} : { clientId: user.clientId ?? "__none__" },
    orderBy: { createdAt: "desc" },
    include: {
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      runs: { orderBy: { createdAt: "desc" }, take: 1, select: { status: true } },
    },
    take: 50,
  });

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted">{user.name} · {user.client?.name ?? user.role}</p>
        </div>
        <div className="flex gap-3">
          {isStaff(user.role) && <Link href="/admin" className="rounded-full border border-white/20 px-4 py-2 text-sm font-medium hover:bg-surface-2">Admin</Link>}
          {user.role === "client" && (
            <Link href="/projects/new" className="rounded-full bg-gradient-to-r from-primary to-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-[0_10px_20px_rgba(37,99,235,0.35)] hover:brightness-110">+ Nueva auditoría</Link>
          )}
          <LogoutButton />
        </div>
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-surface">
        {projects.length === 0 ? (
          <p className="p-8 text-center text-muted">No tienes proyectos todavía.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-bg-alt text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">URL</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Análisis</th>
                <th className="px-4 py-3">Pago</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => {
                const run = p.runs[0];
                const payment = p.payments[0];
                return (
                  <tr key={p.id} className="border-t border-line">
                    <td className="max-w-xs truncate px-4 py-3 font-medium">{p.normalizedUrl}</td>
                    <td className="px-4 py-3">{STATUS_LABELS[p.status] ?? p.status}</td>
                    <td className="px-4 py-3">{run ? RUN_STATUS_LABELS[run.status] ?? run.status : "—"}</td>
                    <td className="px-4 py-3">{payment ? `${payment.status} · $${payment.amount}` : "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/projects/${p.id}`} className="font-medium text-accent hover:underline">Ver</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
