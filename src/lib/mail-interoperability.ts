/** Standard identifiers, not app-specific dot/canonical-address normalization. */
export const INTEROPERABILITY_DOMAINS = ["mailcripty.com", "mailcripty.eu"] as const;
export type InteroperabilityDomain = (typeof INTEROPERABILITY_DOMAINS)[number];

export const MTA_STS_POLICY_ID = "2026122502";
export const MTA_STS_MAX_AGE = 86400;
export const MTA_STS_MX: Record<InteroperabilityDomain, readonly string[]> = {
  // mx1 è elencato prima del cambio dei record MX: una policy già in cache deve
  // riconoscere il nuovo nodo dal primo minuto. I nodi Cloudflare restano finché servono.
  "mailcripty.com": ["mx1.mailcripty.com", "route1.mx.cloudflare.net", "route2.mx.cloudflare.net", "route3.mx.cloudflare.net"],
  "mailcripty.eu": ["mx1.mailcripty.com", "route1.mx.cloudflare.net", "route2.mx.cloudflare.net", "route3.mx.cloudflare.net"],
};

export function asMailDomain(domain: string): InteroperabilityDomain | null {
  return INTEROPERABILITY_DOMAINS.find((value) => value === domain) ?? null;
}

export function mtaStsPolicy(domain: InteroperabilityDomain): string {
  // Enforce only after SMTP certificate/STARTTLS checks and successful reporting.
  return ["version: STSv1", "mode: testing", ...MTA_STS_MX[domain].map((mx) => `mx: ${mx}`), `max_age: ${MTA_STS_MAX_AGE}`, ""].join("\n");
}

/** WKD requires ASCII case-folding only; dots and non-ASCII characters stay intact. */
export function wkdLocalPart(local: string): string {
  return local.replace(/[A-Z]/g, (character) => character.toLowerCase());
}

export async function wkdHash(local: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(wkdLocalPart(local))));
  const alphabet = "ybndrfg8ejkmcpqxot1uwisza345h769";
  let value = 0;
  let bits = 0;
  let output = "";
  for (const byte of digest) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      output += alphabet[(value >>> bits) & 31];
    }
  }
  return output;
}

export function bytesFromBase64(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}

export function bytesToBase64(value: Uint8Array): string {
  let binary = "";
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export type WkdLookup = { domain: InteroperabilityDomain; hash: string; local: string | null };

export function parseWkdRequest(request: Request): WkdLookup | null {
  const url = new URL(request.url);
  const match = url.pathname.match(/^\/\.well-known\/openpgpkey\/(?:(mailcripty\.(?:com|eu))\/)?hu\/([ybndrfg8ejkmcpqxot1uwisza345h769]{32})$/);
  if (!match) return null;
  const pathDomain = match[1];
  const advanced = url.hostname.match(/^openpgpkey\.(mailcripty\.(?:com|eu))$/)?.[1];
  const direct = asMailDomain(url.hostname);
  // A local preview can exercise either format; published hosts must match exactly.
  const localPreview = url.hostname === "localhost";
  const domain = pathDomain
    ? asMailDomain(pathDomain) && (advanced === pathDomain || localPreview) ? asMailDomain(pathDomain) : null
    : direct ?? (localPreview ? "mailcripty.com" : null);
  const hash = match[2];
  if (!domain || !hash) return null;
  const locals = url.searchParams.getAll("l");
  if (locals.length > 1) return null;
  const local = locals[0] ?? null;
  if (local !== null && (!local || local.length > 64 || /[\s@/\\\x00-\x1f\x7f]/.test(local))) return null;
  return { domain, hash, local: local === null ? null : wkdLocalPart(local) };
}

export const WKD_HEADERS = {
  "content-type": "application/octet-stream",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, HEAD, OPTIONS",
  "x-content-type-options": "nosniff",
  // Avoid serving revoked/deleted keys from a shared cache.
  "cache-control": "no-store",
};

type PublicKeyRecord = { public_key_base64: string; address: string };

/** Dependency injection keeps protocol tests independent of infrastructure. */
export async function wkdResponse(
  request: Request,
  lookup: (input: WkdLookup) => Promise<PublicKeyRecord | null>,
  validate: (bytes: Uint8Array<ArrayBuffer>, address: string) => Promise<void>,
): Promise<Response> {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: WKD_HEADERS });
  if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405, headers: { ...WKD_HEADERS, allow: "GET, HEAD, OPTIONS" } });
  const input = parseWkdRequest(request);
  if (!input || (input.local !== null && await wkdHash(input.local) !== input.hash)) {
    return new Response(null, { status: 404, headers: WKD_HEADERS });
  }
  try {
    const row = await lookup(input);
    if (!row) return new Response(null, { status: 404, headers: WKD_HEADERS });
    const at = row.address.lastIndexOf("@");
    const local = row.address.slice(0, at);
    if (at < 1 || row.address.slice(at + 1) !== input.domain || await wkdHash(local) !== input.hash) {
      return new Response(null, { status: 503, headers: WKD_HEADERS });
    }
    const bytes = bytesFromBase64(row.public_key_base64);
    await validate(bytes, row.address);
    return new Response(request.method === "HEAD" ? null : bytes, { headers: WKD_HEADERS });
  } catch {
    return new Response(null, { status: 503, headers: WKD_HEADERS });
  }
}