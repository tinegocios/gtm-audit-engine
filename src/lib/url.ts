const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /\.localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^169\.254\./,
  /^0\.0\.0\.0$/,
  /^\[?::1\]?$/,
  /^\[?fe80:/i,
  /^\[?fc/i,
  /^\[?fd/i,
];

export class UrlValidationError extends Error {}

export function normalizeUrl(input: string): string {
  let raw = input.trim();
  // Accept bare domains ("example.com", "example.com:8080/path") by
  // prepending https:// when no scheme is present.
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(raw) && !/^https?:/i.test(raw)) {
    raw = `https://${raw}`;
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UrlValidationError("URL inválida");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new UrlValidationError("Solo se permiten URLs http o https");
  }
  if (url.username || url.password) {
    throw new UrlValidationError("La URL no debe incluir credenciales");
  }
  const host = url.hostname.toLowerCase();
  if (PRIVATE_HOST_PATTERNS.some((p) => p.test(host))) {
    throw new UrlValidationError("No se permiten hosts locales o redes privadas");
  }
  url.hash = "";
  if (url.pathname === "") url.pathname = "/";
  return url.toString();
}

export function getOrigin(url: string): string {
  const u = new URL(url);
  return `${u.protocol}//${u.host}`;
}
