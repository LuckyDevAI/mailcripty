/** Riduce una segnalazione CSP a dati non personali: mai query, token o indirizzi completi. */
export type CspViolation = { directive: string; blocked: string; page: string };

export const CSP_REPORT_MAX_BYTES = 16 * 1024;

function text(value: unknown): string {
  return typeof value === "string" ? value.replace(/[^\x20-\x7e]/g, "").slice(0, 200) : "";
}

/** Solo l'origine della risorsa bloccata (o la parola chiave, es. "inline"). */
function originOnly(value: unknown): string {
  const raw = text(value);
  if (!URL.canParse(raw)) return /^[a-z-]{1,24}$/.test(raw) ? raw : "";
  const url = new URL(raw);
  return url.origin === "null" ? url.protocol : url.origin;
}

/** Solo la prima parte del percorso: i link protetti contengono un codice segreto. */
function pageOnly(value: unknown): string {
  const raw = text(value);
  return URL.canParse(raw) ? `/${new URL(raw).pathname.split("/")[1] ?? ""}` : "";
}

export function parseCspReports(payload: unknown): CspViolation[] {
  const items = Array.isArray(payload) ? payload.slice(0, 10) : [payload];
  const out: CspViolation[] = [];
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const legacy = record["csp-report"];
    const body = (legacy ?? (record["type"] === "csp-violation" ? record["body"] : null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") continue;
    const directive = text(body["effectiveDirective"] ?? body["effective-directive"] ?? body["violated-directive"]).split(" ")[0] ?? "";
    if (!/^[a-z-]{3,40}$/.test(directive)) continue;
    out.push({
      directive,
      blocked: originOnly(body["blockedURL"] ?? body["blocked-uri"]),
      page: pageOnly(body["documentURL"] ?? body["document-uri"]),
    });
  }
  return out;
}
