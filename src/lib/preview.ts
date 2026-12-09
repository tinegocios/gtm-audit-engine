import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { fetchHomePage, type SnapshotData } from "@/lib/fetcher";
import { analyzeSite } from "@/lib/analyzer";
import { connectionStepsFor } from "@/lib/connection-steps";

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

  const content = {
    url: normalized,
    productSummary: analysis.productSummary,
    brandScore: analysis.brandFindings.score,
    genericRisk: analysis.brandFindings.genericRisk,
    aiLikelihood: analysis.brandFindings.aiGeneratedLikelihood.level,
    recommendedChannels: analysis.recommendedChannels,
    topFindings: analysis.findings.slice(0, 4).map((f) => ({ category: f.category, title: f.title, summary: f.summary, confidence: f.confidence })),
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
  };

  return prisma.preview.create({
    data: { url: rawUrl.trim(), normalizedUrl: normalized, contentJson: content as Prisma.InputJsonValue },
  });
}
