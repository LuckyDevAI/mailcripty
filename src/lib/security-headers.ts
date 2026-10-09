/**
 * Header di sicurezza applicati a ogni risposta HTML.
 * Mitigano il rischio client-side (XSS, injection di script, clickjacking,
 * downgrade HTTP) descritto nell'analisi dei fattori di rischio.
 */

const SELF = "'self'";

// Origini realmente usate dall'app.
const SCRIPT_SRC = [
  SELF,
  "'unsafe-inline'", // richiesto dagli script di idratazione inline di TanStack Start
  "https://cdn.paddle.com",
  "https://*.paddle.com",
  "https://pagead2.googlesyndication.com",
  "https://googleads.g.doubleclick.net",
  "https://*.googlesyndication.com",
  "https://*.lovable.app",
  "https://*.lovable.dev",
  "https://challenges.cloudflare.com",
  // Traduttore locale: motore WebAssembly (web e app desktop)
  "'wasm-unsafe-eval'",
  // Il worker di Transformers.js nasce da un URL blob: (vedi worker-src qui sotto)
  "blob:",
  "https://cdn.jsdelivr.net",
];

const CONNECT_SRC = [
  SELF,
  "https://*.supabase.co",
  "wss://*.supabase.co",
  "https://*.paddle.com",
  "https://ai.gateway.lovable.dev",
  "https://connector-gateway.lovable.dev",
  "https://*.lovable.app",
  "https://*.lovable.dev",
  "wss://*.lovable.dev",
  "https://*.googlesyndication.com",
  "https://challenges.cloudflare.com",
  // Traduttore locale: download una tantum dei modelli, poi in cache
  "https://huggingface.co",
  "https://*.huggingface.co",
  "https://*.hf.co",
  "https://cdn.jsdelivr.net",
];

const FRAME_ANCESTORS = [SELF, "https://*.lovable.app", "https://*.lovable.dev", "https://lovable.dev"];

export function buildContentSecurityPolicy(isDev: boolean): string {
  const scriptSrc = isDev ? [...SCRIPT_SRC, "'unsafe-eval'"] : SCRIPT_SRC;
  const connectSrc = isDev ? [...CONNECT_SRC, "ws:", "http://localhost:*"] : CONNECT_SRC;

  const directives: Array<[string, string[]]> = [
    ["default-src", [SELF]],
    ["base-uri", [SELF]],
    ["object-src", ["'none'"]],
    ["script-src", scriptSrc],
    ["style-src", [SELF, "'unsafe-inline'", "https://fonts.googleapis.com"]],
    ["font-src", [SELF, "https://fonts.gstatic.com", "data:"]],
    ["img-src", [SELF, "data:", "blob:", "https:"]],
    ["media-src", [SELF, "data:", "blob:"]],
    ["connect-src", connectSrc],
    ["worker-src", [SELF, "blob:"]],
    ["frame-src", [SELF, "https://*.paddle.com", "https://*.googlesyndication.com", "https://googleads.g.doubleclick.net", "https://challenges.cloudflare.com"]],
    ["frame-ancestors", FRAME_ANCESTORS],
    ["form-action", [SELF]],
    ["manifest-src", [SELF]],
  ];

  const policy = directives.map(([name, values]) => `${name} ${values.join(" ")}`);
  if (!isDev) policy.push("upgrade-insecure-requests");
  return policy.join("; ");
}

export function applySecurityHeaders(response: Response, isDev: boolean): Response {
  const headers = response.headers;
  const contentType = headers.get("content-type") ?? "";
  const isHtml = contentType.includes("text/html");

  if (isHtml && !headers.has("content-security-policy")) {
    headers.set("content-security-policy", buildContentSecurityPolicy(isDev));
  }

  if (!isDev && !headers.has("strict-transport-security")) {
    headers.set("strict-transport-security", "max-age=63072000; includeSubDomains; preload");
  }

  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "strict-origin-when-cross-origin");
  headers.set("x-frame-options", "SAMEORIGIN");
  headers.set(
    "permissions-policy",
    "camera=(), microphone=(), geolocation=(), interest-cohort=(), payment=(self)",
  );
  headers.set("cross-origin-opener-policy", "same-origin-allow-popups");

  return response;
}
