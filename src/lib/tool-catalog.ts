export interface SeedTool {
  slug: string;
  name: string;
  category: string;
  integrationType: "api" | "mcp" | "manual" | "simulated";
  priority: number;
  description: string;
  limitation: string;
  source: string;
}

export const TOOL_CATALOG: SeedTool[] = [
  // Analytics
  { slug: "google-analytics-4", name: "Google Analytics 4", category: "Analytics", integrationType: "api", priority: 1, description: "Analítica web estándar con eventos y funnels.", limitation: "Requiere propiedad GA4 y tagging correcto.", source: "directorio_gtm.csv" },
  { slug: "posthog", name: "PostHog", category: "Analytics", integrationType: "api", priority: 2, description: "Analítica de producto con replay y feature flags.", limitation: "Curva de aprendizaje mayor que GA4.", source: "directorio_gtm.csv" },
  { slug: "plausible", name: "Plausible", category: "Analytics", integrationType: "api", priority: 3, description: "Analítica ligera y privacy-friendly.", limitation: "Menos profundidad de funnels que GA4.", source: "directorio_gtm.csv" },
  { slug: "mixpanel", name: "Mixpanel", category: "Analytics", integrationType: "api", priority: 4, description: "Analítica de eventos para productos digitales.", limitation: "Pricing por volumen de eventos.", source: "directorio_gtm.csv" },
  // SEO/GEO
  { slug: "semrush", name: "Semrush", category: "SEO/GEO", integrationType: "api", priority: 1, description: "SEO, keywords, backlinks y auditoría de dominio.", limitation: "Licencia costosa; usar solo datos necesarios.", source: "directorio_gtm.csv" },
  { slug: "dataforseo", name: "DataForSEO", category: "SEO/GEO", integrationType: "api", priority: 2, description: "API de datos SEO/GEO de bajo costo por consulta.", limitation: "Requiere integración técnica.", source: "directorio_gtm.csv" },
  { slug: "ahrefs", name: "Ahrefs", category: "SEO/GEO", integrationType: "api", priority: 3, description: "Backlinks y keywords orgánicas.", limitation: "Licencia costosa.", source: "directorio_gtm.csv" },
  { slug: "similarweb", name: "Similarweb", category: "SEO/GEO", integrationType: "api", priority: 4, description: "Inteligencia de mercado y tráfico estimado.", limitation: "Estimaciones, no datos reales del sitio.", source: "directorio_gtm.csv" },
  // Conversación
  { slug: "meta-cloud-api", name: "Meta Cloud API (WhatsApp)", category: "Conversación/mensajería", integrationType: "api", priority: 1, description: "WhatsApp Business oficial para captación y seguimiento.", limitation: "Requiere verificación de negocio Meta.", source: "directorio_gtm.csv" },
  { slug: "twilio", name: "Twilio", category: "Conversación/mensajería", integrationType: "api", priority: 2, description: "SMS, WhatsApp y voz con APIs consolidadas.", limitation: "Costo por mensaje.", source: "directorio_gtm.csv" },
  { slug: "unipile", name: "Unipile", category: "Conversación/mensajería", integrationType: "api", priority: 3, description: "Mensajería multicanal (LinkedIn, WhatsApp, email).", limitation: "Dependencia de APIs no oficiales en algunos canales.", source: "directorio_gtm.csv" },
  // CRM
  { slug: "hubspot", name: "HubSpot", category: "CRM", integrationType: "mcp", priority: 1, description: "CRM + marketing con MCP operativo documentado.", limitation: "Confirmar permisos y plan antes de conectar.", source: "directorio_gtm.csv" },
  { slug: "pipedrive", name: "Pipedrive", category: "CRM", integrationType: "api", priority: 2, description: "CRM de pipeline simple y visual.", limitation: "Revisar límites del plan.", source: "directorio_gtm.csv" },
  { slug: "zoho-crm", name: "Zoho CRM", category: "CRM", integrationType: "api", priority: 3, description: "CRM económico con buena cobertura funcional.", limitation: "UI menos moderna.", source: "directorio_gtm.csv" },
  { slug: "attio", name: "Attio", category: "CRM", integrationType: "api", priority: 4, description: "CRM moderno con buena API.", limitation: "Menos marketing automation nativo.", source: "directorio_gtm.csv" },
  // Marketing automation
  { slug: "brevo", name: "Brevo", category: "Marketing automation", integrationType: "api", priority: 1, description: "Email + WhatsApp marketing con plan gratuito generoso.", limitation: "Límites en plan gratuito.", source: "directorio_gtm.csv" },
  { slug: "customer-io", name: "Customer.io", category: "Marketing automation", integrationType: "api", priority: 2, description: "Automatización de mensajería por comportamiento.", limitation: "Requiere volumen para ser costo-efectivo.", source: "directorio_gtm.csv" },
  { slug: "klaviyo", name: "Klaviyo", category: "Marketing automation", integrationType: "api", priority: 3, description: "Marketing para e-commerce (email/SMS).", limitation: "Enfocado a e-commerce.", source: "directorio_gtm.csv" },
  { slug: "activecampaign", name: "ActiveCampaign", category: "Marketing automation", integrationType: "api", priority: 4, description: "Automatización con CRM incluido.", limitation: "Curva de configuración.", source: "directorio_gtm.csv" },
  { slug: "mautic", name: "Mautic", category: "Marketing automation", integrationType: "api", priority: 5, description: "Marketing automation open source self-hosted.", limitation: "Requiere operación y hosting propio.", source: "directorio_gtm.csv" },
  // Pagos
  { slug: "stripe", name: "Stripe", category: "Pagos/monetización", integrationType: "api", priority: 1, description: "Pagos, suscripciones y webhooks estándar.", limitation: "Requiere cuenta verificada para producción.", source: "directorio_gtm.csv" },
  { slug: "shopify-payments", name: "Shopify", category: "Pagos/monetización", integrationType: "api", priority: 2, description: "E-commerce completo con pagos integrados.", limitation: "Comisiones por plan y transacción.", source: "directorio_gtm.csv" },
  // Web/CMS
  { slug: "webflow", name: "Webflow", category: "Web/CMS", integrationType: "api", priority: 1, description: "CMS visual para landings de conversión rápidas.", limitation: "Límites de CMS en planes bajos.", source: "directorio_gtm.csv" },
  { slug: "contentful", name: "Contentful", category: "Web/CMS", integrationType: "api", priority: 2, description: "Headless CMS para contenido estructurado.", limitation: "Requiere frontend propio.", source: "directorio_gtm.csv" },
  // Experimentos
  { slug: "growthbook", name: "GrowthBook", category: "Experimento", integrationType: "api", priority: 1, description: "Experimentación open source con feature flags.", limitation: "Requiere implementación técnica.", source: "directorio_gtm.csv" },
  { slug: "statsig", name: "Statsig", category: "Experimento", integrationType: "api", priority: 2, description: "Experimentación y feature management.", limitation: "Plan gratuito limitado.", source: "directorio_gtm.csv" },
  { slug: "optimizely", name: "Optimizely", category: "Experimento", integrationType: "api", priority: 3, description: "Experimentación enterprise.", limitation: "Costo alto para SMB.", source: "directorio_gtm.csv" },
];
