import {
  buildSynthesisPrompt,
  extractJson,
  sanitizeSynthesis,
  type CodexResult,
  type CodexSynthesis,
  type SynthesisInput,
} from "@/lib/codex";

// Gemini API (AI Studio key or Vertex-style GEMINI_API_KEY).
// Default model: gemini-2.5-flash — fast and cheap; override with GEMINI_MODEL.

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export function isGeminiConfigured() {
  return !!process.env.GEMINI_API_KEY;
}

export async function synthesizeWithGemini(input: SynthesisInput): Promise<CodexResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { data: null, tokensUsed: null, error: "GEMINI_API_KEY no configurada" };

  const model = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";
  const prompt = buildSynthesisPrompt(input);

  try {
    const res = await fetch(`${API_BASE}/${model}:generateContent?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.4,
          maxOutputTokens: 8192,
        },
        safetySettings: [
          { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_ONLY_HIGH" },
          { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_ONLY_HIGH" },
          { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_ONLY_HIGH" },
          { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_ONLY_HIGH" },
        ],
      }),
      signal: AbortSignal.timeout(120_000),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return { data: null, tokensUsed: null, error: `Gemini ${res.status}: ${body.slice(0, 200)}` };
    }

    const json = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
      usageMetadata?: { totalTokenCount?: number };
    };
    const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    if (!text) return { data: null, tokensUsed: null, error: "Gemini devolvió respuesta vacía" };

    const data: CodexSynthesis = sanitizeSynthesis(extractJson(text));
    const tokensUsed = json.usageMetadata?.totalTokenCount ?? null;
    const hasContent = Object.values(data).some((v) => (typeof v === "string" ? !!v : v && Object.keys(v).length > 0));
    return { data: hasContent ? data : null, tokensUsed };
  } catch (e) {
    return { data: null, tokensUsed: null, error: e instanceof Error ? e.message.slice(0, 300) : "Gemini falló" };
  }
}
