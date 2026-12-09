import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser, isStaff } from "@/lib/session";
import { prisma } from "@/lib/db";
import { ProjectActions } from "@/components/project-actions";

const STATUS_LABELS: Record<string, string> = {
  draft: "Borrador",
  paid: "Pagado",
  analyzing: "Analizando",
  completed: "Completado",
  failed: "Falló",
};

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      payments: { orderBy: { createdAt: "desc" } },
      runs: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  if (!project) notFound();
  if (!isStaff(user.role) && project.clientId !== user.clientId) redirect("/dashboard");

  const paid = project.payments.some((p) => p.status === "paid");
  const latestPayment = project.payments[0];
  const latestRun = project.runs[0];

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <Link href="/dashboard" className="text-sm text-muted hover:text-ink">← Dashboard</Link>
      <h1 className="mt-2 break-all text-2xl font-bold">{project.normalizedUrl}</h1>
      <p className="mt-1 text-sm text-muted">
        Estado: {STATUS_LABELS[project.status] ?? project.status}
        {latestPayment && ` · Pago: ${latestPayment.status} ($${latestPayment.amount} ${latestPayment.currency}, ${latestPayment.method})`}
      </p>
      {project.businessContext && (
        <p className="mt-3 rounded-lg bg-surface-2 p-3 text-sm text-ink">Contexto: {project.businessContext}</p>
      )}

      <div className="mt-6">
        <ProjectActions projectId={project.id} paid={paid} runStatus={latestRun?.status ?? null} />
      </div>

      {latestRun && (
        <div className="mt-8 rounded-2xl border border-line bg-surface p-6">
          <h2 className="font-semibold">Último análisis</h2>
          <p className="mt-1 text-sm text-muted">
            Estado: {latestRun.status}
            {latestRun.error && <span className="text-red-400"> — {latestRun.error}</span>}
          </p>
          {latestRun.status === "completed" && (
            <Link href={`/projects/${project.id}/report`} className="mt-3 inline-block text-sm font-medium text-accent hover:underline">
              Abrir reporte completo →
            </Link>
          )}
        </div>
      )}
    </main>
  );
}
