import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { Logo } from "@/components/logo";
import { PrintButton } from "@/components/print-button";
import { AnalysisProgress } from "@/components/analysis-progress";
import { ReportView, type ReportContent } from "@/components/report-view";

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
        <div className="mt-10 flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-accent/30 bg-accent/10">
            <svg className="h-7 w-7 animate-spin text-accent" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
              <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
          <h1 className="mt-6 text-2xl font-bold">Generando tu reporte GTM</h1>
          <p className="mt-2 max-w-md text-sm text-muted">
            Esto tarda entre 30 y 90 segundos. Puedes dejar esta página abierta; el reporte aparecerá solo.
          </p>
          <AnalysisProgress token={token} initialStatus={run?.status ?? "queued"} />
          <code className="mt-6 rounded-lg border border-line bg-surface px-4 py-2 text-xs text-accent">/r/{token}</code>
        </div>
      )}
    </main>
  );
}
