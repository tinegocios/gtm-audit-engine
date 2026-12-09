import * as cheerio from "cheerio";
import { getOrigin, normalizeUrl } from "@/lib/url";

const UA = "GTM-AuditBot/1.0";
const MAX_PAGES = 10;
const PAGE_TIMEOUT_MS = 15_000;
const TOTAL_BUDGET_MS = 90_000;
const SKIP_EXTENSIONS = /\.(jpe?g|png|gif|webp|svg|ico|css|js|mjs|map|pdf|zip|mp4|mp3|woff2?|ttf|eot|xml|json|webmanifest)(\?|$)/i;

export interface SnapshotData {
  url: string;
  pageType: string;
  html: string | null;
  textContent: string;
  metadataJson: Record<string, unknown>;
}

export class SiteFetchError extends Error {}

async function fetchText(url: string, timeoutMs = PAGE_TIMEOUT_MS): Promise<string> {
  const res = await fetch(url, {
    headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml" },
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new SiteFetchError(`HTTP ${res.status} en ${url}`);
  const ct = res.headers.get("content-type") ?? "";
  if (!ct.includes("html") && !ct.includes("text")) {
    throw new SiteFetchError(`Content-Type no HTML en ${url}`);
  }
  return res.text();
}

async function fetchRobotsDisallows(origin: string): Promise<string[]> {
  try {
    const text = await fetchText(`${origin}/robots.txt`, 8_000);
    const disallows: string[] = [];
    let applies = false;
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.split("#")[0].trim();
      if (!line) continue;
      const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
      if (!m) continue;
      const field = m[1].toLowerCase();
      const value = m[2].trim();
      if (field === "user-agent") {
        applies = value === "*" || value.toLowerCase() === "gtmauditbot";
      } else if (field === "disallow" && applies && value) {
        disallows.push(value);
      }
    }
    return disallows;
  } catch {
    return [];
  }
}

function isAllowed(path: string, disallows: string[]): boolean {
  return !disallows.some((d) => d !== "" && path.startsWith(d));
}

function classifyPage(url: string): string {
  const path = new URL(url).pathname.toLowerCase();
  if (/(pricing|precios|planes|price)/.test(path)) return "pricing";
  if (/(product|producto|servicios|services|soluciones|solutions|features|caracteristicas)/.test(path)) return "product";
  if (/(about|nosotros|quienes|team|empresa)/.test(path)) return "about";
  if (/(contact|contacto|agendar|demo)/.test(path)) return "contact";
  if (path === "/" || path === "") return "home";
  return "other";
}

function cleanText(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

function extractSnapshot(html: string, url: string): Omit<SnapshotData, "html"> {
  const $ = cheerio.load(html);
  $("script,style,noscript,svg,iframe,form").remove();

  const title = cleanText($("title").first().text());
  const description = cleanText($('meta[name="description"]').attr("content") ?? "");
  const headings = {
    h1: $("h1").map((_, el) => cleanText($(el).text())).get().filter(Boolean).slice(0, 10),
    h2: $("h2").map((_, el) => cleanText($(el).text())).get().filter(Boolean).slice(0, 15),
    h3: $("h3").map((_, el) => cleanText($(el).text())).get().filter(Boolean).slice(0, 15),
  };

  const origin = getOrigin(url);
  const internalLinks = new Set<string>();
  const externalLinks = new Set<string>();
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") ?? "";
    try {
      const u = new URL(href, url);
      if (SKIP_EXTENSIONS.test(u.pathname)) return;
      u.hash = "";
      const s = u.toString();
      if (u.origin === origin) internalLinks.add(s); else externalLinks.add(s);
    } catch { /* ignore */ }
  });

  const buttons = $("button, [role='button'], input[type='submit'], .btn, .button")
    .map((_, el) => cleanText($(el).text() || $(el).attr("value") || ""))
    .get()
    .filter(Boolean)
    .slice(0, 30);

  const ctaLinks = $("a[href]")
    .map((_, el) => ({ text: cleanText($(el).text()), href: $(el).attr("href") ?? "" }))
    .get()
    .filter((l) => /comprar|buy|agendar|demo|contacto|contact|cotiza|quote|empezar|start|prueba|trial|suscrib|subscribe/i.test(l.text))
    .slice(0, 20);

  const bodyText = cleanText($("body").text()).slice(0, 15000);

  const emails = Array.from(bodyText.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)).map((m) => m[0]).slice(0, 10);
  const phones = Array.from(bodyText.matchAll(/(?:\+?\d[\d\s().-]{7,}\d)/g)).map((m) => m[0].trim()).slice(0, 10);
  const prices = Array.from(bodyText.matchAll(/(?:\$|USD|MXN|EUR|€|US\$)\s?\d[\d,.]*/g)).map((m) => m[0].trim()).slice(0, 20);

  const colors = new Set<string>();
  const fontFamilies = new Set<string>();
  $("[style]").each((_, el) => {
    const style = $(el).attr("style") ?? "";
    for (const m of style.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) colors.add(m[0]);
    const ff = style.match(/font-family\s*:\s*([^;]+)/i);
    if (ff) fontFamilies.add(ff[1].trim());
  });
  $("style").each((_, el) => {
    const css = $(el).text();
    for (const m of css.matchAll(/#[0-9a-fA-F]{6}\b/g)) colors.add(m[0]);
    for (const m of css.matchAll(/font-family\s*:\s*([^;}{]+)/gi)) {
      const fam = m[1].split(",")[0].replace(/["']/g, "").trim();
      if (fam && fam.length < 40) fontFamilies.add(fam);
    }
  });

  const images = $("img[src]").map((_, el) => $(el).attr("src") ?? "").get().filter(Boolean).slice(0, 20);
  const logoCandidates = $("img[alt]").map((_, el) => ({ alt: $(el).attr("alt") ?? "", src: $(el).attr("src") ?? "" }))
    .get().filter((i) => /logo|brand|logotipo/i.test(i.alt + i.src)).slice(0, 5);

  const socialProfiles = Array.from(bodyText.matchAll(/(?:facebook|instagram|linkedin|twitter|x\.com|tiktok|youtube)\.com\/[^\s"')]+/gi)).map((m) => m[0]).slice(0, 10);

  const lang = $("html").attr("lang") ?? "";

  return {
    url,
    pageType: classifyPage(url),
    textContent: bodyText,
    metadataJson: {
      title,
      description,
      headings,
      internalLinks: Array.from(internalLinks).slice(0, 100),
      externalLinks: Array.from(externalLinks).slice(0, 50),
      buttons,
      ctaLinks,
      emails,
      phones,
      prices,
      images,
      logoCandidates,
      socialProfiles,
      colors: Array.from(colors).slice(0, 20),
      fontFamilies: Array.from(fontFamilies).slice(0, 10),
      lang,
      hasViewport: $('meta[name="viewport"]').length > 0,
      wordCount: bodyText.split(/\s+/).filter(Boolean).length,
    },
  };
}

function linkScore(href: string): number {
  const path = new URL(href).pathname.toLowerCase();
  if (path === "/" || path === "") return 0;
  let score = 100;
  if (/(pricing|precios|planes)/.test(path)) score -= 60;
  if (/(product|producto|servicios|services|soluciones)/.test(path)) score -= 50;
  if (/(about|nosotros|contact|contacto)/.test(path)) score -= 40;
  if (/(blog|news|prensa|empleos|careers)/.test(path)) score += 60;
  if (path.split("/").filter(Boolean).length > 2) score += 30;
  return score;
}

export async function fetchHomePage(baseUrl: string): Promise<SnapshotData> {
  const normalized = normalizeUrl(baseUrl);
  const html = await fetchText(normalized);
  const snap = extractSnapshot(html, normalized);
  return { ...snap, html };
}

export async function fetchSite(baseUrl: string): Promise<SnapshotData[]> {
  const normalized = normalizeUrl(baseUrl);
  const origin = getOrigin(normalized);
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  const disallows = await fetchRobotsDisallows(origin);

  const homeHtml = await fetchText(normalized);
  const home = extractSnapshot(homeHtml, normalized);
  const results: SnapshotData[] = [{ ...home, html: homeHtml }];

  if (disallows.includes("/")) {
    return results;
  }

  const meta = home.metadataJson as { internalLinks?: string[] };
  const candidates = (meta.internalLinks ?? [])
    .map((href) => {
      try {
        const u = new URL(href);
        return { href: u.toString(), path: u.pathname, score: linkScore(href) };
      } catch { return null; }
    })
    .filter((c): c is { href: string; path: string; score: number } => c !== null)
    .filter((c) => c.href !== normalized && isAllowed(c.path, disallows))
    .sort((a, b) => a.score - b.score);

  const seen = new Set([normalized]);
  for (const c of candidates) {
    if (results.length >= MAX_PAGES || Date.now() > deadline) break;
    if (seen.has(c.href)) continue;
    seen.add(c.href);
    try {
      const html = await fetchText(c.href);
      const snap = extractSnapshot(html, c.href);
      results.push({ ...snap, html });
    } catch {
      // skip unreachable pages
    }
  }
  return results;
}
