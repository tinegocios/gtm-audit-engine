import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { fetchHomePage, type SnapshotData } from "@/lib/fetcher";
import { analyzeSite } from "@/lib/analyzer";
import { connectionStepsFor } from "@/lib/connection-steps";
import { synthesizePreviewWithGemini, isGeminiConfigured } from "@/lib/gemini";

export class PreviewError extends Error {}

const PREVIEW_TOOL_CATEGORIES = ["Analytics", "SEO/GEO", "Conversación/mensajería", "CRM", "Web/CMS"];

export async function createPreview(rawUrl: string) {
  const { normalizeUrl, UrlValidationError } = await import("@/lib/url");
  let normalized: string;
  try {
    normalized = normalizeUrl(rawUrl);
  } catch (e) {
    throw new PreviewError(e instanceof UrlValidationError ? e.message : "URL inválida");
  }

  let snapshot: SnapshotData;
  try {
    snapshot = await fetchHomePage(normalized);
  } catch (e) {
    throw new PreviewError(`No pudimos leer el sitio: ${e instanceof Error ? e.message : "error desconocido"}`);
  }

  const analysis = analyzeSite({ url: normalized, snapshots: [snapshot] });

  // Pick top tools per relevant category for the light preview
  const wanted = Array.from(new Set([...analysis.toolCategories, ...PREVIEW_TOOL_CATEGORIES])).slice(0, 6);
  const tools = await prisma.tool.findMany({ where: { status: "active", category: { in: wanted } } });
  const byCat = new Map<string, typeof tools>();
  for (const t of tools) {
    const list = byCat.get(t.category) ?? [];
    list.push(t);
    byCat.set(t.category, list);
  }
  const suggestedTools = wanted.flatMap((cat) =>
    (byCat.get(cat) ?? [])
      .sort((a, b) => ((a.metadataJson as { priority?: number }).priority ?? 99) - ((b.metadataJson as { priority?: number }).priority ?? 99))
      .slice(0, 1)
      .map((t) => {
        const meta = t.metadataJson as { description?: string; limitation?: string; cost?: string };
        return {
          name: t.name,
          slug: t.slug,
          category: cat,
          integrationType: t.integrationType,
          description: meta.description ?? "",
          limitation: meta.limitation ?? "",
          connectionSteps: connectionStepsFor(cat),
        };
      }),
  ).slice(0, 6);

  // Light LLM synthesis of the home page — enriches prose/KPIs; heuristic stays as fallback.
  let llm: Awaited<ReturnType<typeof synthesizePreviewWithGemini>>["data"] = null;
  let llmMeta: Prisma.InputJsonObject = { engine: "heuristic" };
  const enginePref = (process.env.LLM_ENGINE ?? "auto").toLowerCase();
  if (enginePref !== "off" && isGeminiConfigured()) {
    const res = await synthesizePreviewWithGemini({
      url: normalized,
      productSummary: analysis.productSummary,
      valueProposition: analysis.valueProposition,
      conversionPath: analysis.conversionPath,
      brandScore: analysis.brandFindings.score,
      genericRisk: analysis.brandFindings.genericRisk,
      aiLikelihood: analysis.brandFindings.aiGeneratedLikelihood.level,
      recommendedChannels: analysis.recommendedChannels,
      findings: analysis.findings.slice(0, 6).map((f) => ({ category: f.category, title: f.title, summary: f.summary, confidence: f.confidence })),
      signals: analysis.signals,
      textExcerpt: snapshot.textContent ?? "",
    });
    llm = res.data;
    llmMeta = res.data
      ? { engine: "gemini", tokensUsed: res.tokensUsed }
      : { engine: "heuristic", llmEngine: "gemini", llmError: res.error ?? "sin respuesta válida" };
  }

  const content = {
    url: normalized,
    productSummary: llm?.productSummary ?? analysis.productSummary,
    insight: llm?.insight ?? null,
    brandScore: llm?.brandScore ?? analysis.brandFindings.score,
    genericRisk: llm?.genericRisk ?? analysis.brandFindings.genericRisk,
    aiLikelihood: llm?.aiLikelihood ?? analysis.brandFindings.aiGeneratedLikelihood.level,
    recommendedChannels: llm?.recommendedChannels?.length ? llm.recommendedChannels : analysis.recommendedChannels,
    signals: analysis.signals,
    topFindings: (llm?.topFindings?.length ? llm.topFindings : analysis.findings.slice(0, 4).map((f) => ({ category: f.category, title: f.title, summary: f.summary, confidence: f.confidence }))),
    suggestedTools,
    fullReportIncludes: [
      "Diagnóstico completo del producto e ICP",
      "Auditoría de marca con puntaje y evidencia",
      "Estrategia GTM con canales priorizados",
      "Stack completo de herramientas con guía de conexión",
      "Plan de acción 30/60/90 y riesgos",
    ],
    pagesAnalyzed: 1,
    confidence: analysis.confidence,
    llm: llmMeta,
  };

  return prisma.preview.create({
    data: { url: rawUrl.trim(), normalizedUrl: normalized, contentJson: content as Prisma.InputJsonValue },
  });
}
