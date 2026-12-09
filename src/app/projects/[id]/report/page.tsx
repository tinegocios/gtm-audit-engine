import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser, isStaff } from "@/lib/session";
import { prisma } from "@/lib/db";
import { PrintButton } from "@/components/print-button";
import { ReportView, type ReportContent } from "@/components/report-view";

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const project = await prisma.project.findUnique({ where: { id }, select: { clientId: true, normalizedUrl: true } });
  if (!project) notFound();
  if (!isStaff(user.role) && project.clientId !== user.clientId) redirect("/dashboard");

  const run = await prisma.analysisRun.findFirst({
    where: { projectId: id, status: "completed" },
    orderBy: { createdAt: "desc" },
    include: { report: true },
  });
  if (!run?.report) redirect(`/projects/${id}`);

  const c = run.report.contentJson as ReportContent;

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
      <div className="flex items-center justify-between">
        <Link href={`/projects/${id}`} className="text-sm text-muted hover:text-ink">← Proyecto</Link>
        <PrintButton />
      </div>

      <div className="mt-4">
        <ReportView content={c} url={project.normalizedUrl} />
      </div>

      <footer className="mt-12 border-t border-line pt-6 text-xs text-muted">
        Generado por GTM Audit Engine · auditoría automática con revisión humana disponible para analistas.
      </footer>
    </main>
  );
}
