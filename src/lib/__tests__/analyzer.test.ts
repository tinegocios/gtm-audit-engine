import { describe, it, expect } from "vitest";
import { analyzeSite } from "../analyzer";
import type { SnapshotData } from "../fetcher";

function snap(url: string, pageType: string, text: string, meta: Record<string, unknown> = {}): SnapshotData {
  return {
    url,
    pageType,
    html: null,
    textContent: text,
    metadataJson: {
      title: "Test",
      headings: { h1: ["Llevamos tu empresa al siguiente nivel"] },
      ctaLinks: [{ text: "Agendar demo", href: "/contacto" }],
      prices: ["$999 MXN"],
      emails: ["hola@test.com"],
      ...meta,
    },
  };
}

describe("analyzeSite", () => {
  it("detecta sitio genérico con claims repetidos", () => {
    const text = Array(20).fill("Soluciones integrales que impulsan tu negocio hacia la excelencia y la innovación.").join(" ");
    const out = analyzeSite({
      url: "https://example.com",
      snapshots: [snap("https://example.com/", "home", text)],
    });
    expect(out.brandFindings.genericRisk).toBe("high");
    expect(out.brandFindings.aiGeneratedLikelihood.level).toBe("high");
    expect(out.recommendedChannels.length).toBeGreaterThan(0);
    expect(out.findings.length).toBeGreaterThanOrEqual(4);
  });

  it("produce estrategia y herramientas para sitio rico", () => {
    const text =
      "Vendemos software de gestión para pymes. Precios desde $299 MXN al mes. " +
      "Miles de empresas confían en nosotros. Agenda una demo y cotiza tu plan. ".repeat(10);
    const out = analyzeSite({
      url: "https://saas.test",
      businessContext: "SaaS B2B para pymes mexicanas",
      snapshots: [
        snap("https://saas.test/", "home", text, { wordCount: 500 }),
        snap("https://saas.test/precios", "pricing", text),
        snap("https://saas.test/blog/guia", "other", text),
      ],
    });
    expect(out.confidence).toBe("high");
    expect(out.toolCategories).toContain("Analytics");
    expect(out.evidenceSources.length).toBe(3);
    expect(out.gtmStrategy.length).toBeGreaterThan(20);
  });
});
