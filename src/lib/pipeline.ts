import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { fetchSite, type SnapshotData } from "@/lib/fetcher";
import { analyzeSite } from "@/lib/analyzer";
import { synthesizeWithCodex, type CodexResult, type SynthesisInput } from "@/lib/codex";
import { synthesizeWithGemini, isGeminiConfigured } from "@/lib/gemini";
import { logAudit } from "@/lib/audit";

import { connectionStepsFor as connectionSteps } from "@/lib/connection-steps";

async function selectTools(runId: string, categories: string[]) {
  const tools = await prisma.tool.findMany({ where: { status: "active" } });
  const byCategory = new Map<string, typeof tools>();
  for (const t of tools) {
    const list = byCategory.get(t.category) ?? [];
    list.push(t);
    byCategory.set(t.category, list);
  }

  const recs: { toolId: string; score: number; reasons: string[]; steps: string[]; risks: string[] }[] = [];
  for (const cat of categories) {
    const candidates = byCategory.get(cat) ?? [];
    candidates.sort(
      (a, b) =>
        ((a.metadataJson as { priority?: number }).priority ?? 99) -
        ((b.metadataJson as { priority?: number }).priority ?? 99),
    );
    for (const t of candidates.slice(0, 2)) {
      const meta = t.metadataJson as { description?: string; limitation?: string; cost?: string };
      recs.push({
        toolId: t.id,
        score: 8.5,
        reasons: [
          `Categoría ${cat} alineada con la estrategia recomendada.`,
          meta.description ?? "Herramienta del catálogo GTM.",
        ],
        steps: connectionSteps(cat),
        risks: [meta.limitation ?? "Verificar límites y permisos antes de conectar."],
      });
    }
  }
  // Always ensure a baseline: analytics + crm if missing
  for (const cat of ["Analytics", "CRM"]) {
    if (!categories.includes(cat) && !recs.some((r) => tools.find((t) => t.id === r.toolId)?.category === cat)) {
      const t = (byCategory.get(cat) ?? [])[0];
      if (t) {
        recs.push({
          toolId: t.id,
          score: 7,
          reasons: [`Base mínima de medición y pipeline para ${cat}.`],
          steps: connectionSteps(cat),
          risks: ["Requiere configuración inicial."],
        });
      }
    }
  }

  for (const r of recs.slice(0, 10)) {
    await prisma.toolRecommendation.create({
      data: {
        analysisRunId: runId,
        toolId: r.toolId,
        score: r.score,
        reasonsJson: r.reasons,
        connectionStepsJson: r.steps,
        risksJson: r.risks,
      },
    });
  }
}

export async function runAnalysisPipeline(runId: string) {
  const run = await prisma.analysisRun.findUnique({
    where: { id: runId },
    include: { project: true },
  });
  if (!run) return;

  const setStatus = (status: "queued" | "fetching" | "analyzing" | "synthesizing" | "completed" | "failed", extra?: { error?: string; finished?: boolean }) =>
    prisma.analysisRun.update({
      where: { id: runId },
      data: {
        status,
        error: extra?.error ?? null,
        startedAt: run.startedAt ?? new Date(),
        finishedAt: extra?.finished ? new Date() : undefined,
      },
    });

  try {
    await setStatus("fetching");

    let snapshots: SnapshotData[] = [];
    try {
      snapshots = await fetchSite(run.project.normalizedUrl || run.project.url);
    } catch (fetchErr) {
      // Fallback: reuse latest snapshots for the same normalized URL
      const all = await prisma.siteSnapshot.findMany({
        where: { run: { project: { normalizedUrl: run.project.normalizedUrl } } },
        orderBy: { fetchedAt: "desc" },
        take: 10,
      });
      if (all.length === 0) throw fetchErr;
      snapshots = all.map((s) => ({
        url: s.url,
        pageType: s.pageType,
        html: s.html,
        textContent: s.textContent,
        metadataJson: s.metadataJson as Record<string, unknown>,
      }));
      if (snapshots.length === 0) throw fetchErr;
    }

    for (const s of snapshots) {
      await prisma.siteSnapshot.create({
        data: {
          analysisRunId: runId,
          projectId: run.projectId,
          url: s.url,
          pageType: s.pageType,
          html: s.html ? s.html.slice(0, 200_000) : null,
          textContent: s.textContent,
          metadataJson: s.metadataJson as Prisma.InputJsonValue,
        },
      });
    }

    await setStatus("analyzing");
    const analysis = analyzeSite({
      url: run.project.normalizedUrl,
      businessContext: run.project.businessContext,
      snapshots,
    });

    for (const f of analysis.findings) {
      await prisma.finding.create({
        data: {
          analysisRunId: runId,
          category: f.category,
          title: f.title,
          summary: f.summary,
          confidence: f.confidence,
          evidenceJson: f.evidence as Prisma.InputJsonValue,
        },
      });
    }
    for (const r of analysis.recommendations) {
      await prisma.recommendation.create({
        data: {
          analysisRunId: runId,
          type: r.type,
          title: r.title,
          rationale: r.rationale,
          priority: r.priority,
          payloadJson: r.payload as Prisma.InputJsonValue,
        },
      });
    }

    await setStatus("synthesizing");
    await selectTools(runId, analysis.toolCategories);

    const toolRecs = await prisma.toolRecommendation.findMany({
      where: { analysisRunId: runId },
      include: { tool: true },
    });

    // LLM synthesis — enriches prose fields; heuristic stays as fallback.
    // Engine: LLM_ENGINE=gemini|codex|off (default: gemini if GEMINI_API_KEY, else codex)
    let llmMeta: Prisma.InputJsonObject = { engine: "heuristic" };
    let syn: CodexResult | null = null;
    const synthesisInput: SynthesisInput = {
      url: run.project.normalizedUrl,
      businessContext: run.project.businessContext,
      productSummary: analysis.productSummary,
      inferredICP: analysis.inferredICP,
      valueProposition: analysis.valueProposition,
      offerAndPricing: analysis.offerAndPricing,
      conversionPath: analysis.conversionPath,
      brandFindings: analysis.brandFindings as unknown as Record<string, unknown>,
      gtmStrategy: analysis.gtmStrategy,
      recommendedChannels: analysis.recommendedChannels,
      keyMetrics: analysis.keyMetrics,
      findings: analysis.findings.map((f) => ({ category: f.category, title: f.title, summary: f.summary, confidence: f.confidence })),
      tools: toolRecs.map((t) => ({ name: t.tool.name, category: t.tool.category })),
      textExcerpt: snapshots.map((s) => s.textContent).join("\n").slice(0, 20000),
    };
    const enginePref = (process.env.LLM_ENGINE ?? "auto").toLowerCase();
    const useGemini = enginePref === "gemini" || (enginePref === "auto" && isGeminiConfigured());
    const useCodex = enginePref === "codex" || (enginePref === "auto" && !isGeminiConfigured());
    if (enginePref !== "off" && (useGemini || useCodex)) {
      const engineName = useGemini ? "gemini" : "codex-cli";
      try {
        syn = useGemini ? await synthesizeWithGemini(synthesisInput) : await synthesizeWithCodex(synthesisInput);
        llmMeta = syn.data
          ? { engine: engineName, tokensUsed: syn.tokensUsed }
          : { engine: "heuristic", llmEngine: engineName, llmError: syn.error ?? "sin respuesta válida" };
      } catch (e) {
        llmMeta = { engine: "heuristic", llmEngine: engineName, llmError: e instanceof Error ? e.message : "error LLM" };
      }
    }
    const llm = syn?.data ?? null;

    const content = {
      executiveSummary: llm?.executiveSummary ?? `${analysis.productSummary} Confianza del análisis: ${analysis.confidence}.`,
      product: {
        summary: llm?.product?.summary ?? analysis.productSummary,
        icp: llm?.product?.icp ?? analysis.inferredICP,
        valueProposition: llm?.product?.valueProposition ?? analysis.valueProposition,
        offerAndPricing: llm?.product?.offerAndPricing ?? analysis.offerAndPricing,
        conversionPath: llm?.product?.conversionPath ?? analysis.conversionPath,
      },
      brand: analysis.brandFindings,
      gtm: {
        strategy: llm?.gtm?.strategy ?? analysis.gtmStrategy,
        channels: llm?.gtm?.channels ?? analysis.recommendedChannels,
        keyMetrics: llm?.gtm?.keyMetrics ?? analysis.keyMetrics,
        differentiationSignals: llm?.gtm?.differentiationSignals ?? analysis.differentiationSignals,
      },
      tools: toolRecs.map((tr) => ({
        name: tr.tool.name,
        slug: tr.tool.slug,
        category: tr.tool.category,
        integrationType: tr.tool.integrationType,
        score: Number(tr.score),
        reasons: tr.reasonsJson,
        connectionSteps: tr.connectionStepsJson,
        risks: tr.risksJson,
        status: "recommended",
      })),
      plan: {
        d30: llm?.plan?.d30 ?? [
          "Instalar analítica y CRM base.",
          "Corregir titular y CTA principal.",
          "Publicar una landing de conversión dedicada.",
        ],
        d60: llm?.plan?.d60 ?? [
          "Activar canal principal con presupuesto acotado.",
          "Medir CPL y tasa de calificación semanalmente.",
        ],
        d90: llm?.plan?.d90 ?? [
          "Revisar resultados y versionar la estrategia.",
          "Escalar el canal ganador y pausar el resto.",
        ],
      },
      risks: llm?.risks ?? analysis.risks,
      signals: analysis.signals,
      findingsByCategory: Object.entries(
        analysis.findings.reduce<Record<string, number>>((acc, f) => {
          acc[f.category] = (acc[f.category] ?? 0) + 1;
          return acc;
        }, {}),
      ).map(([category, count]) => ({ category, count })),
      sources: analysis.evidenceSources,
      meta: {
        url: run.project.normalizedUrl,
        analyzedAt: new Date().toISOString(),
        pagesAnalyzed: snapshots.length,
        confidence: analysis.confidence,
        llm: llmMeta,
      },
    };

    await prisma.report.create({
      data: {
        analysisRunId: runId,
        version: 1,
        status: "published",
        contentJson: content,
        publishedAt: new Date(),
      },
    });

    await prisma.project.update({
      where: { id: run.projectId },
      data: { status: "completed" },
    });
    await setStatus("completed", { finished: true });
    await logAudit({
      actorUserId: null,
      clientId: run.project.clientId,
      action: "analysis.completed",
      entityType: "analysis_run",
      entityId: runId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error desconocido";
    await setStatus("failed", { error: message, finished: true });
    await prisma.project.update({
      where: { id: run.projectId },
      data: { status: "failed" },
    });
    await logAudit({
      actorUserId: null,
      clientId: run.project.clientId,
      action: "analysis.failed",
      entityType: "analysis_run",
      entityId: runId,
      metadata: { error: message },
    });
  }
}
