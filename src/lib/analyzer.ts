import type { SnapshotData } from "@/lib/fetcher";

type Meta = {
  title?: string;
  description?: string;
  headings?: { h1?: string[]; h2?: string[]; h3?: string[] };
  buttons?: string[];
  ctaLinks?: { text: string; href: string }[];
  emails?: string[];
  phones?: string[];
  prices?: string[];
  images?: string[];
  logoCandidates?: { alt: string; src: string }[];
  socialProfiles?: string[];
  colors?: string[];
  fontFamilies?: string[];
  lang?: string;
  hasViewport?: boolean;
  wordCount?: number;
  internalLinks?: string[];
  externalLinks?: string[];
};

const GENERIC_PHRASES = [
  "soluciones integrales", "impulsa tu negocio", "lleva tu empresa al siguiente nivel",
  "excelencia", "pasión por", "compromiso con la calidad", "servicio excepcional",
  "transforma tu", "revoluciona", "innovación", "sinergia", "valor agregado",
  "we are passionate", "world-class", "cutting-edge", "best-in-class",
];

const CTA_PATTERN = /comprar|buy|agendar|demo|contacto|contact|cotiza|quote|empezar|start|prueba|trial|suscrib|subscribe|registr|sign.?up|descargar|download|reservar|book/i;
const B2B_PATTERN = /empresa|empresas|negocio|negocios|equipo|equipos|pymes?|corporativo|b2b|industria|clientes|clientes potenciales/i;
const B2C_PATTERN = /persona|personas|usuario|usuarios|hogar|familia|consumidor|b2c|tienda|shop| moda|ropa|comida|restaurante/i;
const ECOMMERCE_PATTERN = /envío|envios|shipping|carrito|cart|checkout|tienda|shop|store|producto|products?|precio|price|\$|mxn|usd/gi;
const SERVICE_PATTERN = /servicio|servicios|consultoría|consultoria|agencia|desarrollo|software|app|aplicación|plataforma|solución|solucion/i;

function allText(snaps: SnapshotData[]): string {
  return snaps.map((s) => s.textContent).join("\n").slice(0, 40000);
}

function homeMeta(snaps: SnapshotData[]): Meta {
  const home = snaps.find((s) => s.pageType === "home") ?? snaps[0];
  return (home?.metadataJson ?? {}) as Meta;
}

function countMatches(text: string, re: RegExp): number {
  return (text.match(re) ?? []).length;
}

export interface AnalysisOutput {
  productSummary: string;
  inferredICP: string;
  valueProposition: string;
  offerAndPricing: string;
  conversionPath: string;
  brandFindings: {
    score: number;
    verbalIdentity: string;
    visualIdentity: string;
    genericRisk: "low" | "medium" | "high";
    aiGeneratedLikelihood: { level: "low" | "medium" | "high"; justification: string };
  };
  differentiationSignals: string[];
  gtmStrategy: string;
  recommendedChannels: string[];
  keyMetrics: string[];
  risks: string[];
  confidence: "high" | "medium" | "low";
  signals: { key: string; label: string; present: boolean; detail: string }[];
  findings: { category: string; title: string; summary: string; confidence: "high" | "medium" | "low"; evidence: Record<string, unknown> }[];
  recommendations: { type: string; title: string; rationale: string; priority: "high" | "medium" | "low"; payload: Record<string, unknown> }[];
  toolCategories: string[];
  evidenceSources: { url: string; pageType: string; title?: string }[];
}

export function analyzeSite(input: { url: string; businessContext?: string | null; snapshots: SnapshotData[] }): AnalysisOutput {
  const { url, businessContext, snapshots } = input;
  const meta = homeMeta(snapshots);
  const text = allText(snapshots);
  const h1 = meta.headings?.h1?.[0] ?? meta.title ?? "";
  const description = meta.description ?? "";
  const lower = text.toLowerCase();

  const hasPricing = (meta.prices?.length ?? 0) > 0 || /pricing|precios|planes|price/i.test(url) || countMatches(lower, /\$\s?\d|usd|mxn|precio/i) > 2;
  const hasCTA = (meta.ctaLinks?.length ?? 0) > 0 || (meta.buttons ?? []).some((b) => CTA_PATTERN.test(b));
  const hasContact = (meta.emails?.length ?? 0) > 0 || (meta.phones?.length ?? 0) > 0 || snapshots.some((s) => s.pageType === "contact");
  const hasSocialProof = countMatches(lower, /testimonio|testimonial|cliente|customers|caso de éxito|case study|reviews?|reseñas|\d+\s*(\+|\+)\s*(empresas|clientes|usuarios)/i) > 0;
  const hasBlog = snapshots.some((s) => /blog|noticias|news/i.test(s.url));
  const hasMultiplePages = snapshots.length > 2;
  const wordCount = meta.wordCount ?? text.split(/\s+/).filter(Boolean).length;
  const thinContent = wordCount < 300;

  const b2bScore = countMatches(lower, B2B_PATTERN);
  const b2cScore = countMatches(lower, B2C_PATTERN);
  const ecomScore = countMatches(lower, ECOMMERCE_PATTERN);
  const serviceScore = countMatches(lower, SERVICE_PATTERN);

  const businessType = ecomScore >= 8 ? "e-commerce" : serviceScore >= 5 || b2bScore >= 3 ? "servicios/B2B" : "mixto";

  const genericHits = GENERIC_PHRASES.filter((p) => lower.includes(p));
  const genericCount = GENERIC_PHRASES.reduce(
    (acc, p) => acc + Math.max(0, lower.split(p).length - 1),
    0,
  );
  const genericRisk: "low" | "medium" | "high" =
    genericHits.length >= 5 || genericCount >= 15 ? "high" : genericHits.length >= 2 || genericCount >= 6 ? "medium" : "low";

  const aiLikelihood: "low" | "medium" | "high" =
    genericHits.length >= 4 || genericCount >= 20 || (thinContent && genericHits.length >= 2)
      ? "high"
      : genericHits.length >= 2 || genericCount >= 6
        ? "medium"
        : "low";

  const brandScore = Math.max(
    20,
    100 -
      genericHits.length * 8 -
      (thinContent ? 20 : 0) -
      (!hasSocialProof ? 10 : 0) -
      (!hasContact ? 8 : 0) -
      (!hasCTA ? 12 : 0),
  );

  const colors = meta.colors ?? [];
  const fonts = meta.fontFamilies ?? [];
  const visualIdentity = `Se detectaron ${colors.length} colores y ${fonts.length} familias tipográficas en los estilos del sitio. ${colors.length <= 3 ? "Paleta limitada: posible identidad visual poco desarrollada." : "Variedad visual moderada."}`;

  const verbalIdentity = h1
    ? `Mensaje principal detectado: "${h1.slice(0, 140)}". ${description ? `Descripción: "${description.slice(0, 160)}"` : "Sin meta description clara."}`
    : "No se detectó un titular principal claro (h1).";

  const productSummary = [
    meta.title ? `Título del sitio: ${meta.title}.` : "",
    description ? `Propuesta visible: ${description}` : "",
    businessContext ? `Contexto proporcionado por el cliente: ${businessContext}` : "",
    `Tipo de negocio inferido: ${businessType}.`,
  ].filter(Boolean).join(" ");

  const inferredICP =
    b2bScore > b2cScore
      ? "Equipos de trabajo, empresas o negocios que necesitan el producto/servicio para operación o crecimiento."
      : b2cScore > b2bScore
        ? "Consumidores o usuarios finales que buscan el producto directamente."
        : "Audiencia mixta: validar con el cliente cuál segmento convierte mejor.";

  const valueProposition = h1 || description || "No se identificó una propuesta de valor explícita en el contenido visible.";

  const offerAndPricing = hasPricing
    ? `Se detectaron señales de precio/oferta (${(meta.prices ?? []).slice(0, 5).join(", ") || "menciones de precios"}).`
    : "No se observaron precios ni estructura de oferta clara en las páginas capturadas.";

  const conversionPath = hasCTA
    ? `El sitio presenta ${meta.ctaLinks?.length ?? 0} CTAs relevantes (${(meta.ctaLinks ?? []).slice(0, 3).map((c) => c.text).join(", ") || "botones de acción"}).`
    : "No se detectaron CTAs claros; el camino de conversión es débil o implícito.";

  const differentiationSignals = [
    hasSocialProof ? "Pruebas sociales o menciones de clientes detectadas." : "Falta evidencia social visible (testimonios, logos, casos).",
    genericHits.length === 0 ? "Pocos claims genéricos detectados." : `Claims genéricos frecuentes: ${genericHits.slice(0, 5).join(", ")}.`,
    hasMultiplePages ? `El sitio tiene ${snapshots.length} páginas capturadas con estructura navegable.` : "Sitio de una sola página o navegación limitada.",
    hasBlog ? "Tiene sección de contenido/blog (útil para SEO y autoridad)." : "Sin blog ni contenido editorial detectado.",
  ];

  const recommendedChannels: string[] = [];
  if (hasBlog || thinContent) recommendedChannels.push("SEO/contenido");
  if (/es|mx|latam/i.test(meta.lang ?? "") || /[áéíóúñ¿¡]/i.test(text.slice(0, 3000))) recommendedChannels.push("WhatsApp/conversación");
  if (ecomScore >= 5 || hasPricing) recommendedChannels.push("Ads de intención (Google/Meta)");
  if (b2bScore >= 3) recommendedChannels.push("LinkedIn/outbound B2B");
  if (!hasCTA || !hasContact) recommendedChannels.push("Optimización de conversión (CRO)");
  if (recommendedChannels.length === 0) recommendedChannels.push("SEO/contenido", "Ads de intención (Google/Meta)");

  const toolCategories = Array.from(
    new Set([
      "Analytics",
      "SEO/GEO",
      "Conversación/mensajería",
      "CRM",
      "Marketing automation",
      "Pagos/monetización",
      "Web/CMS",
      "Experimento",
    ]),
  );

  const gtmStrategy = `Para un negocio tipo ${businessType} con ${inferredICP.toLowerCase()}, la estrategia inicial debe priorizar: (1) clarificar la propuesta de valor en la home, (2) instalar analítica y CRM para medir el funnel, (3) activar 1-2 canales según la evidencia (${recommendedChannels.slice(0, 3).join(", ")}) y (4) crear una landing de conversión dedicada con CTA único. La estrategia es viva: se revisa con los resultados de cada experimento.`;

  const keyMetrics = [
    "Visitantes únicos y fuentes de tráfico",
    "Tasa de conversión de CTA principal",
    "Leads calificados por canal",
    "Costo por lead / por reunión",
    "Tasa de cierre de reuniones",
  ];

  const risks = [
    genericRisk !== "low" ? `Riesgo de marca genérica/AI (${genericRisk}): conviene diferenciar el mensaje.` : "",
    thinContent ? "Contenido insuficiente para SEO; expandir páginas clave." : "",
    !hasSocialProof ? "Sin pruebas sociales: agregar casos, testimonios o logos." : "",
    !hasCTA ? "Sin CTA claro: definir una acción primaria." : "",
  ].filter(Boolean) as string[];

  const signals = [
    {
      key: "valueProp",
      label: "Propuesta de valor clara",
      present: !!(h1 || description),
      detail: h1 ? `Titular: "${h1.slice(0, 80)}"` : "Sin titular ni descripción que explique qué ofrece el negocio.",
    },
    {
      key: "cta",
      label: "CTA de conversión visible",
      present: hasCTA,
      detail: hasCTA ? `${meta.ctaLinks?.length ?? 0} enlaces/CTAs detectados.` : "No se detectaron llamadas a la acción claras.",
    },
    {
      key: "contact",
      label: "Canal de contacto",
      present: hasContact,
      detail: hasContact ? "Email, teléfono o página de contacto presente." : "Sin email, teléfono ni página de contacto detectados.",
    },
    {
      key: "pricing",
      label: "Oferta o precios visibles",
      present: hasPricing,
      detail: hasPricing ? "Señales de precios u oferta detectadas." : "Sin estructura de precios visible.",
    },
    {
      key: "socialProof",
      label: "Prueba social",
      present: hasSocialProof,
      detail: hasSocialProof ? "Testimonios, clientes o casos de éxito mencionados." : "Sin testimonios ni casos de clientes visibles.",
    },
    {
      key: "content",
      label: "Contenido suficiente",
      present: !thinContent,
      detail: `${wordCount} palabras en la home${thinContent ? " — contenido escaso para SEO" : ""}.`,
    },
    {
      key: "editorial",
      label: "Blog o contenido editorial",
      present: hasBlog,
      detail: hasBlog ? "Sección de blog/noticias detectada." : "Sin blog ni sección editorial.",
    },
    {
      key: "structure",
      label: "Navegación estructurada",
      present: hasMultiplePages || (meta.internalLinks?.length ?? 0) > 5,
      detail: `${snapshots.length} página(s) analizada(s), ${meta.internalLinks?.length ?? 0} enlaces internos en home.`,
    },
  ];

  const findings = [
    {
      category: "product",
      title: "Propuesta de valor y oferta",
      summary: productSummary,
      confidence: (description ? "high" : "medium") as "high" | "medium" | "low",
      evidence: { title: meta.title, description, pages: snapshots.length },
    },
    {
      category: "conversion",
      title: "Camino de conversión",
      summary: conversionPath,
      confidence: hasCTA ? ("high" as const) : ("medium" as const),
      evidence: { ctaLinks: meta.ctaLinks, buttons: meta.buttons },
    },
    {
      category: "brand",
      title: "Claridad y consistencia del mensaje",
      summary: verbalIdentity,
      confidence: h1 ? ("high" as const) : ("low" as const),
      evidence: { h1: meta.headings?.h1, wordCount: meta.wordCount },
    },
    {
      category: "brand",
      title: "Riesgo de contenido genérico/AI",
      summary: `Nivel ${genericRisk}. ${aiLikelihood === "low" ? "Bajo riesgo aparente." : `Factores: ${genericHits.slice(0, 4).join(", ") || "contenido escaso"}.`}`,
      confidence: "medium" as const,
      evidence: { genericHits, thinContent },
    },
    {
      category: "gtm",
      title: "Canales recomendados",
      summary: `Canales priorizados: ${recommendedChannels.join(", ")}.`,
      confidence: "medium" as const,
      evidence: { businessType, b2bScore, b2cScore, ecomScore },
    },
  ];

  const recommendations = [
    {
      type: "channel",
      title: "Priorizar canales según evidencia",
      rationale: recommendedChannels.join("; "),
      priority: "high" as const,
      payload: { channels: recommendedChannels },
    },
    {
      type: "message",
      title: "Reescribir titular principal con propuesta de valor concreta",
      rationale: "El titular actual es genérico o no comunica el resultado para el cliente.",
      priority: "high" as const,
      payload: { currentH1: h1 },
    },
    {
      type: "experiment",
      title: "Test A/B de CTA principal",
      rationale: "Medir si un CTA de acción directa ('Agendar demo') supera al actual.",
      priority: "medium" as const,
      payload: { metric: "conversion_rate" },
    },
    {
      type: "tool",
      title: "Instalar analítica y CRM antes de gastar en ads",
      rationale: "Sin medición no hay atribución ni optimización por resultados.",
      priority: "high" as const,
      payload: {},
    },
  ];

  return {
    productSummary,
    inferredICP,
    valueProposition,
    offerAndPricing,
    conversionPath,
    brandFindings: {
      score: brandScore,
      verbalIdentity,
      visualIdentity,
      genericRisk,
      aiGeneratedLikelihood: {
        level: aiLikelihood,
        justification: `${genericHits.length} frases genéricas detectadas${thinContent ? " y contenido escaso" : ""}.`,
      },
    },
    differentiationSignals,
    gtmStrategy,
    recommendedChannels,
    keyMetrics,
    risks,
    confidence: snapshots.length > 1 && !thinContent ? "high" : "medium",
    signals,
    findings,
    recommendations,
    toolCategories,
    evidenceSources: snapshots.map((s) => ({ url: s.url, pageType: s.pageType, title: (s.metadataJson as Meta).title })),
  };
}
