// Maps tool catalog slugs to logo assets in /public/logos.
// Fallback: monogram initials rendered by ToolIcon.
export const TOOL_LOGOS: Record<string, string> = {
  "google-analytics-4": "ga4.svg",
  posthog: "posthog.svg",
  plausible: "plausible.png",
  mixpanel: "mixpanel.svg",
  semrush: "semrush.svg",
  dataforseo: "dataforseo.png",
  ahrefs: "ahrefs.png",
  similarweb: "similarweb.svg",
  "meta-cloud-api": "whatsapp.svg",
  twilio: "twilio.png",
  unipile: "unipile.png",
  hubspot: "hubspot.svg",
  pipedrive: "pipedrive.png",
  "zoho-crm": "zoho.svg",
  attio: "attio.png",
  brevo: "brevo.svg",
  "customer-io": "customerio.png",
  klaviyo: "klaviyo.png",
  activecampaign: "activecampaign.png",
  mautic: "mautic.svg",
  stripe: "stripe.svg",
  "shopify-payments": "shopify.svg",
  webflow: "webflow.svg",
  contentful: "contentful.svg",
  growthbook: "growthbook.png",
  statsig: "statsig.png",
  optimizely: "optimizely.png",
};

export function toolLogo(slug: string): string | null {
  return TOOL_LOGOS[slug] ?? null;
}

export function toolMonogram(name: string): string {
  const words = name.replace(/[^a-zA-Z0-9 ]/g, "").trim().split(/\s+/);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}
