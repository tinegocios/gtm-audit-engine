import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { Logo } from "@/components/logo";
import { PrintButton } from "@/components/print-button";
import { ReportPoller } from "@/components/report-poller";
import { ReportView, type ReportContent } from "@/components/report-view";

const RUN_LABELS: Record<string, string> = {
  queued: "En cola…",
  fetching: "Leyendo tu sitio…",
  analyzing: "Analizando producto y marca…",
  synthesizing: "Generando estrategia y stack de herramientas…",
  failed: "El análisis falló",
};

export default async function PublicReportPage({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const project = await prisma.project.findUnique({
    where: { publicToken: token },
    include: {
      runs: { orderBy: { createdAt: "desc" }, take: 1, include: { report: true } },
    },
  });
  if (!project) notFound();

  const run = project.runs[0];
  const report = run?.status === "completed" ? run.report : null;

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
      <header className="flex items-center justify-between">
        <Link href="/"><Logo /></Link>
        {report && <PrintButton />}
      </header>

      {report ? (
        <>
          <div className="mt-6">
            <ReportView content={report.contentJson as ReportContent} url={project.normalizedUrl} />
          </div>
          <footer className="mt-12 border-t border-line pt-6 text-xs text-muted">
            Generado por GTM Audit Engine · guarda este link para volver a tu reporte.
            <br />
            ¿Quieres que operemos tus canales y cobremos solo por resultados? Escríbenos.
          </footer>
        </>
      ) : (
        <div className="mt-16 flex flex-col items-center text-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-line border-t-accent" />
          <h1 className="mt-6 text-2xl font-bold">Generando tu reporte GTM</h1>
          <p className="mt-2 max-w-md text-sm text-muted">
            {run ? (RUN_LABELS[run.status] ?? "Procesando…") : "Iniciando análisis…"}
            {run?.error ? ` — ${run.error}` : ""}
          </p>
          <p className="mt-6 text-xs text-muted">
            Puedes dejar esta página abierta; el reporte aparecerá solo. También puedes volver después con este link.
          </p>
          <code className="mt-4 rounded-lg border border-line bg-surface px-4 py-2 text-xs text-accent">/r/{token}</code>
          <ReportPoller token={token} />
        </div>
      )}
    </main>
  );
}
