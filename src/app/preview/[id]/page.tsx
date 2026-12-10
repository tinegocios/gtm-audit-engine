import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { Logo } from "@/components/logo";
import { ClaimForm } from "@/components/claim-form";
import { ToolIcon } from "@/components/tool-icon";
import { ScoreGauge, KpiCard, SignalList, ConfidenceMeter, LevelChip, HBars } from "@/components/charts";
import type { PreviewContent } from "@/components/report-view";

const CONFIDENCE_LABEL: Record<string, string> = { high: "alta", medium: "media", low: "baja" };
const RISK_LABEL: Record<string, string> = { low: "bajo", medium: "medio", high: "alto" };

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const preview = await prisma.preview.findUnique({ where: { id } });
  if (!preview) notFound();
  const c = preview.contentJson as unknown as PreviewContent;

  const signalsOk = (c.signals ?? []).filter((s) => s.present).length;
  const channels = c.recommendedChannels ?? [];
  const channelItems = channels.map((ch, i) => ({
    label: ch,
    value: channels.length - i,
    display: `#${i + 1}`,
    color: i === 0 ? "#38bdf8" : "#2563eb",
  }));

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
      <header className="flex items-center justify-between">
        <Link href="/"><Logo /></Link>
        <Link href="/" className="text-sm text-muted hover:text-ink">← Analizar otro sitio</Link>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">Vista previa del análisis</p>
          <h1 className="mt-2 break-all text-3xl font-bold">{c.url}</h1>
          <p className="mt-2 text-sm text-muted">
            {c.pagesAnalyzed ?? 1} página analizada · confianza {CONFIDENCE_LABEL[c.confidence ?? ""] ?? c.confidence ?? "—"}
            {c.llm?.engine === "gemini" ? " · sintetizado con IA" : ""}
          </p>

          {/* KPIs principales */}
          <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-line bg-surface p-4">
              <ScoreGauge score={c.brandScore ?? 0} label="Puntaje de marca" />
            </div>
            <KpiCard
              label="Señales de conversión"
              value={`${signalsOk}/${c.signals?.length ?? 0}`}
              hint="Elementos clave detectados en la home"
              tone={signalsOk >= 5 ? "good" : signalsOk >= 3 ? "warn" : "bad"}
            />
            <KpiCard
              label="Canales recomendados"
              value={channels.length}
              hint="Prioridad de activación GTM"
              tone="accent"
            />
            <KpiCard
              label="Riesgo de mensaje genérico"
              value={<LevelChip level={c.genericRisk} label={RISK_LABEL[c.genericRisk ?? ""] ?? c.genericRisk} />}
              hint="Prob. contenido AI"
              tone={c.genericRisk === "low" ? "good" : c.genericRisk === "high" ? "bad" : "warn"}
            />
          </section>

          {c.insight && (
            <div className="mt-6 rounded-2xl border border-accent/25 bg-accent/5 p-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">Insight principal</p>
              <p className="mt-2 text-base font-medium leading-relaxed text-ink">{c.insight}</p>
            </div>
          )}

          {c.productSummary && (
            <section className="mt-8">
              <h2 className="border-b border-line pb-2 text-xl font-bold">Lo que entendimos de tu producto</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink">{c.productSummary}</p>
            </section>
          )}

          {c.signals && c.signals.length > 0 && (
            <section className="mt-8">
              <SignalList signals={c.signals} />
            </section>
          )}

          {c.topFindings && c.topFindings.length > 0 && (
            <section className="mt-8">
              <h2 className="border-b border-line pb-2 text-xl font-bold">Hallazgos principales</h2>
              <div className="mt-4 flex flex-col gap-3">
                {c.topFindings.map((f) => (
                  <div key={f.title} className="rounded-xl border border-line bg-surface p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-semibold text-ink">{f.title}</p>
                      <ConfidenceMeter confidence={f.confidence} />
                    </div>
                    <p className="mt-1 text-sm text-muted">{f.summary}</p>
                    <p className="mt-2 text-xs uppercase tracking-wide text-accent">{f.category}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {channels.length > 0 && (
            <section className="mt-8">
              <h2 className="border-b border-line pb-2 text-xl font-bold">Canales que probablemente funcionan</h2>
              <p className="mt-2 text-sm text-muted">Ordenados por prioridad sugerida para este negocio.</p>
              <div className="mt-4 rounded-xl border border-line bg-surface p-5">
                <HBars items={channelItems} />
              </div>
            </section>
          )}

          {c.suggestedTools && c.suggestedTools.length > 0 && (
            <section className="mt-8">
              <h2 className="border-b border-line pb-2 text-xl font-bold">Herramientas que probablemente necesites</h2>
              <p className="mt-2 text-sm text-muted">Selección preliminar del catálogo GTM. El reporte completo incluye el stack exacto con guía de conexión paso a paso.</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {c.suggestedTools.map((t) => (
                  <div key={t.slug} className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4">
                    <ToolIcon slug={t.slug} name={t.name} />
                    <div>
                      <p className="font-semibold text-ink">{t.name}</p>
                      <p className="mt-0.5 text-xs uppercase tracking-wide text-muted">{t.category} · {t.integrationType}</p>
                      {t.description && <p className="mt-2 text-sm text-muted">{t.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-8 lg:self-start">
          <ClaimForm previewId={preview.id} />
          {c.fullReportIncludes && (
            <div className="mt-4 rounded-2xl border border-line bg-surface p-6">
              <h3 className="font-semibold">El reporte completo incluye</h3>
              <ul className="mt-3 list-inside list-disc text-sm text-muted">
                {c.fullReportIncludes.map((i) => <li key={i}>{i}</li>)}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}


