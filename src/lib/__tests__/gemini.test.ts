import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { synthesizeWithGemini } from "../gemini";
import type { SynthesisInput } from "../codex";

const input: SynthesisInput = {
  url: "https://example.com", productSummary: "Software", inferredICP: "Empresas",
  valueProposition: "Simplificar trabajo", offerAndPricing: "No observado",
  conversionPath: "Contacto", brandFindings: {}, gtmStrategy: "Diagnóstico",
  recommendedChannels: [], keyMetrics: [], findings: [], tools: [], textExcerpt: "Software empresarial",
};

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "unit-test-api-key");
  vi.stubEnv("GEMINI_MODEL", "gemma-4-26b-a4b-it");
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("Google model synthesis", () => {
  it("uses Gemma 4 with a header credential and parses the synthesis", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ thought: true, text: "{ razonamiento interno que no es la respuesta }" }, { text: JSON.stringify({ executiveSummary: "Diagnóstico respaldado por evidencia." }) }] } }],
      usageMetadata: { totalTokenCount: 42 },
    }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await synthesizeWithGemini(input);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain("/gemma-4-26b-a4b-it:generateContent");
    expect(url).not.toContain("unit-test-api-key");
    expect(options.headers["x-goog-api-key"]).toBe("unit-test-api-key");
    expect(JSON.parse(options.body).generationConfig.responseMimeType).toBeUndefined();
    expect(result.data?.executiveSummary).toContain("evidencia");
    expect(result.tokensUsed).toBe(42);
  });

  it("keeps provider error bodies and credentials out of report errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("unit-test-api-key provider details", { status: 403 })));
    const result = await synthesizeWithGemini(input);
    expect(result.data).toBeNull();
    expect(result.error).toContain("403");
    expect(result.error).not.toContain("unit-test-api-key");
  });
});
