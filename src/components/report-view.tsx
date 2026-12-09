export type ReportContent = {
  executiveSummary?: string;
  product?: { summary?: string; icp?: string; valueProposition?: string; offerAndPricing?: string; conversionPath?: string };
  brand?: { score?: number; verbalIdentity?: string; visualIdentity?: string; genericRisk?: string; aiGeneratedLikelihood?: { level?: string; justification?: string } };
  gtm?: { strategy?: string; channels?: string[]; keyMetrics?: string[]; differentiationSignals?: string[] };
  tools?: { name: string; slug: string; category: string; integrationType: string; score: number; reasons: string[]; connectionSteps: string[]; risks: string[]; status: string }[];
  plan?: { d30?: string[]; d60?: string[]; d90?: string[] };
  risks?: string[];
  sources?: { url: string; pageType: string; title?: string }[];
  meta?: { url?: string; analyzedAt?: string; pagesAnalyzed?: number; confidence?: string };
};

export type PreviewTool = {
  name: string;
  slug: string;
  category: string;
  integrationType: string;
  description?: string;
  limitation?: string;
  connectionSteps?: string[];
};

export type PreviewContent = {
  url: string;
  productSummary?: string;
  brandScore?: number;
  genericRisk?: string;
  aiLikelihood?: string;
  recommendedChannels?: string[];
  topFindings?: { category: string; title: string; summary: string; confidence: string }[];
  suggestedTools?: PreviewTool[];
  fullReportIncludes?: string[];
  pagesAnalyzed?: number;
  confidence?: string;
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="border-b border-line pb-2 text-xl font-bold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Field({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="mt-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 text-sm leading-relaxed text-ink">{value}</p>
    </div>
  );
}

export function ReportView({ content: c, url }: { content: ReportContent; url: string }) {
  return (
    <>
      <header>
        <p className="text-sm font-semibold uppercase tracking-widest text-accent">Reporte de auditoría GTM</p>
        <h1 className="mt-1 break-all text-3xl font-bold">{c.meta?.url ?? url}</h1>
        <p className="mt-2 text-sm text-muted">
          {c.meta?.pagesAnalyzed ?? 0} páginas analizadas · confianza {c.meta?.confidence ?? "—"} · {c.meta?.analyzedAt ? new Date(c.meta.analyzedAt).toLocaleString("es-MX") : ""}
        </p>
      </header>

      <Section title="1. Resumen ejecutivo">
        <p className="text-sm leading-relaxed text-ink">{c.executiveSummary}</p>
      </Section>

      <Section title="2. Entendimiento del producto">
        <Field label="Resumen" value={c.product?.summary} />
        <Field label="ICP inferido" value={c.product?.icp} />
        <Field label="Propuesta de valor" value={c.product?.valueProposition} />
        <Field label="Oferta y precios" value={c.product?.offerAndPricing} />
        <Field label="Camino de conversión" value={c.product?.conversionPath} />
      </Section>

      <Section title="3. Diagnóstico de marca">
        <div className="rounded-xl border border-line bg-surface p-4">
          <p className="text-3xl font-bold text-ink">{c.brand?.score ?? "—"}<span className="text-base font-normal text-muted">/100</span></p>
          <p className="mt-1 text-xs text-muted">Puntaje de marca</p>
        </div>
        <Field label="Identidad verbal" value={c.brand?.verbalIdentity} />
        <Field label="Identidad visual" value={c.brand?.visualIdentity} />
        <Field label="Riesgo genérico" value={c.brand?.genericRisk} />
        <Field label="Probabilidad de contenido AI" value={c.brand?.aiGeneratedLikelihood ? `${c.brand.aiGeneratedLikelihood.level} — ${c.brand.aiGeneratedLikelihood.justification}` : undefined} />
      </Section>

      <Section title="4. Estrategia GTM">
        <Field label="Estrategia" value={c.gtm?.strategy} />
        {c.gtm?.channels && c.gtm.channels.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Canales recomendados</p>
            <ul className="mt-1 list-inside list-disc text-sm text-ink">
              {c.gtm.channels.map((ch) => <li key={ch}>{ch}</li>)}
            </ul>
          </div>
        )}
        {c.gtm?.keyMetrics && (
          <div className="mt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Métricas clave</p>
            <ul className="mt-1 list-inside list-disc text-sm text-ink">
              {c.gtm.keyMetrics.map((m) => <li key={m}>{m}</li>)}
            </ul>
          </div>
        )}
        {c.gtm?.differentiationSignals && (
          <div className="mt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Señales de diferenciación</p>
            <ul className="mt-1 list-inside list-disc text-sm text-ink">
              {c.gtm.differentiationSignals.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </div>
        )}
      </Section>

      <Section title="5. Stack recomendado">
        <div className="flex flex-col gap-4">
          {(c.tools ?? []).map((t) => (
            <details key={t.slug} className="rounded-xl border border-line bg-surface p-4">
              <summary className="cursor-pointer font-semibold">
                {t.name} <span className="ml-2 text-xs font-normal text-muted">{t.category} · {t.integrationType} · score {t.score}</span>
              </summary>
              <div className="mt-3 text-sm">
                <p className="font-medium text-ink">Por qué aplica</p>
                <ul className="mt-1 list-inside list-disc text-ink">
                  {t.reasons.map((r) => <li key={r}>{r}</li>)}
                </ul>
                <p className="mt-3 font-medium text-ink">Guía de conexión</p>
                <ol className="mt-1 list-inside list-decimal text-ink">
                  {t.connectionSteps.map((s) => <li key={s}>{s}</li>)}
                </ol>
                {t.risks.length > 0 && (
                  <>
                    <p className="mt-3 font-medium text-amber-400">Riesgos</p>
                    <ul className="mt-1 list-inside list-disc text-amber-300">
                      {t.risks.map((r) => <li key={r}>{r}</li>)}
                    </ul>
                  </>
                )}
              </div>
            </details>
          ))}
          {(c.tools ?? []).length === 0 && <p className="text-sm text-muted">Sin herramientas recomendadas.</p>}
        </div>
      </Section>

      <Section title="6. Guía de implementación">
        <div className="grid gap-4 sm:grid-cols-3">
          {(["d30", "d60", "d90"] as const).map((k) => (
            <div key={k} className="rounded-xl border border-line bg-surface p-4">
              <p className="font-semibold">{k === "d30" ? "30 días" : k === "d60" ? "60 días" : "90 días"}</p>
              <ul className="mt-2 list-inside list-disc text-sm text-ink">
                {c.plan?.[k]?.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section title="7. Riesgos y supuestos">
        <ul className="list-inside list-disc text-sm text-ink">
          {(c.risks ?? []).map((r) => <li key={r}>{r}</li>)}
          <li>El análisis se basa en contenido público del sitio; no se verificaron métricas internas.</li>
          <li>Las recomendaciones de herramientas requieren credenciales y configuración del cliente.</li>
        </ul>
      </Section>

      <Section title="8. Fuentes y evidencias">
        <ul className="text-sm text-ink">
          {(c.sources ?? []).map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer" className="text-accent hover:underline">{s.url}</a>
              {" "}— {s.pageType}{s.title ? ` · "${s.title}"` : ""}
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
