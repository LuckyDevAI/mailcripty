/**
 * Header di sicurezza applicati a ogni risposta HTML.
 * Mitigano il rischio client-side (XSS, injection di script, clickjacking,
 * downgrade HTTP) descritto nell'analisi dei fattori di rischio.
 *
 * Sui siti pubblici la policy non contiene origini della piattaforma: servono
 * soltanto all'editor, che mostra le anteprime dentro un riquadro.
 */

const SELF = "'self'";

const PUBLIC_HOST = /^(?:(?:www\.)?mailcripty\.(?:com|eu|app)|mailcripty\.lovable\.app)$/;

export function isPublicSiteHost(host: string | null | undefined): boolean {
  return PUBLIC_HOST.test((host ?? "").split(":")[0]!.toLowerCase());
}

/** Motore del traduttore locale: solo questa versione esatta, non l'intero CDN. */
export const ONNX_RUNTIME_VERSION = "1.31.1";
const ONNX_RUNTIME_SRC = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ONNX_RUNTIME_VERSION}/dist/`;

export const CSP_REPORT_PATH = "/api/public/csp-report";

/** Solo il backend di questa app (indirizzo configurato e suo nome diretto), mai un jolly. */
function backendOrigins(): string[] {
  const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
  const ref = import.meta.env["VITE_SUPABASE_PROJECT_ID"] as string | undefined;
  const hosts = new Set<string>();
  if (url && URL.canParse(url)) hosts.add(new URL(url).host);
  if (ref) hosts.add(`${ref}.supabase.co`);
  if (hosts.size === 0) hosts.add("*.supabase.co");
  return [...hosts].flatMap((host) => [`https://${host}`, `wss://${host}`]);
}

export type SecurityContext = { isDev: boolean; host?: string | null };

export function buildContentSecurityPolicy({ isDev, host }: SecurityContext): string {
  const isPublic = isPublicSiteHost(host);
  const editor = isPublic ? [] : ["https://*.lovable.app", "https://*.lovable.dev"];

  const directives: Array<[string, string[]]> = [
    ["default-src", [SELF]],
    ["base-uri", [SELF]],
    ["object-src", ["'none'"]],
    [
      "script-src",
      [
        SELF,
        "'unsafe-inline'", // richiesto dagli script di idratazione inline di TanStack Start
        "https://cdn.paddle.com",
        "https://*.paddle.com",
        "https://challenges.cloudflare.com",
        // Traduttore locale: motore WebAssembly e worker nato da un URL blob:
        "'wasm-unsafe-eval'",
        "blob:",
        ONNX_RUNTIME_SRC,
        ...editor,
        ...(isDev ? ["'unsafe-eval'"] : []),
      ],
    ],
    // Il riquadro di pagamento Paddle carica il proprio foglio di stile dal suo CDN.
    ["style-src", [SELF, "'unsafe-inline'", "https://cdn.paddle.com", "https://sandbox-cdn.paddle.com"]],
    ["font-src", [SELF, "data:"]],
    // https: serve alle immagini delle email dopo il consenso: il riquadro
    // isolato (srcdoc) eredita questa policy e la restringe con la propria.
    ["img-src", [SELF, "data:", "blob:", "https:"]],
    ["media-src", [SELF, "data:", "blob:"]],
    [
      "connect-src",
      [
        SELF,
        ...backendOrigins(),
        "https://*.paddle.com",
        "https://challenges.cloudflare.com",
        // Traduttore locale: download una tantum dei modelli, poi in cache
        "https://huggingface.co",
        "https://*.huggingface.co",
        "https://*.hf.co",
        // Upload e download temporanei degli allegati cifrati su Hetzner Object Storage.
        "https://*.your-objectstorage.com",
        ONNX_RUNTIME_SRC,
        ...editor,
        ...(isPublic ? [] : ["wss://*.lovable.dev", "https://*.lovable.cloud", "wss://*.lovable.cloud"]),
        ...(isDev ? ["ws:", "http://localhost:*"] : []),
      ],
    ],
    ["worker-src", [SELF, "blob:"]],
    ["frame-src", [SELF, "https://*.paddle.com", "https://challenges.cloudflare.com"]],
    ["frame-ancestors", [SELF, ...editor, ...(isPublic ? [] : ["https://lovable.dev"])]],
    ["form-action", [SELF]],
    ["manifest-src", [SELF]],
  ];

  const policy = directives.map(([name, values]) => `${name} ${values.join(" ")}`);
  if (isPublic) policy.push(`report-uri ${CSP_REPORT_PATH}`, "report-to csp");
  if (!isDev) policy.push("upgrade-insecure-requests");
  return policy.join("; ");
}

export function applySecurityHeaders(response: Response, context: SecurityContext): Response {
  const headers = response.headers;
  const contentType = headers.get("content-type") ?? "";
  const isHtml = contentType.includes("text/html");
  const isPublic = isPublicSiteHost(context.host);

  if (isHtml && !headers.has("content-security-policy")) {
    headers.set("content-security-policy", buildContentSecurityPolicy(context));
    if (isPublic) headers.set("reporting-endpoints", `csp="${CSP_REPORT_PATH}"`);
  }

  if (!context.isDev && !headers.has("strict-transport-security")) {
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
  if (isPublic && !headers.has("cross-origin-resource-policy")) {
    headers.set("cross-origin-resource-policy", "same-origin");
  }

  return response;
}
