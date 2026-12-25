// Regole pure del gateway MX: nessun I/O, così sono verificabili con i test.

/** "a.com, b.com" -> ["a.com", "b.com"] */
export function parseList(value) {
  return String(value ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

/** "test-mx.mailcripty.com=mailcripty.com" -> Map(dominio di prova -> dominio reale) */
export function parseRewrites(value) {
  const map = new Map();
  for (const pair of parseList(value)) {
    const [from, to] = pair.split("=");
    if (from && to) map.set(from, to);
  }
  return map;
}

/**
 * Decide se un destinatario SMTP è accettato e con quale indirizzo va consegnato.
 * Solo i domini elencati sono accettati: il gateway non è mai un relay aperto.
 */
export function resolveRecipient(address, { acceptDomains, rewrites }) {
  const clean = String(address ?? "").trim().toLowerCase();
  const at = clean.lastIndexOf("@");
  if (at < 1 || at === clean.length - 1 || /[\s<>]/.test(clean) || clean.length > 320) {
    return { ok: false, code: 501, message: "5.1.3 Bad recipient address syntax" };
  }
  const local = clean.slice(0, at);
  const domain = clean.slice(at + 1);
  const target = rewrites.get(domain) ?? (acceptDomains.includes(domain) ? domain : null);
  if (!target) return { ok: false, code: 550, message: "5.7.1 Relaying denied" };
  return { ok: true, address: `${local}@${target}` };
}

/**
 * Traduce la risposta dell'API nella risposta SMTP al mittente.
 * Fail-closed: 250 solo con conferma esplicita dell'API. Ogni esito incerto è
 * un errore temporaneo (4xx), così il server mittente riprova e nulla va perso.
 */
export function smtpReplyForStatus(status) {
  if (status === 200) return { ok: true, code: 250, message: "2.0.0 Message accepted and encrypted" };
  if (status === 404) return { ok: false, code: 550, message: "5.1.1 Recipient address rejected: user unknown" };
  if (status === 400) return { ok: false, code: 554, message: "5.6.0 Message format not accepted" };
  if (status === 413) return { ok: false, code: 552, message: "5.3.4 Message too large" };
  // Casella piena, sospesa o senza piano attivo: rifiuto definitivo, non una coda infinita.
  if (status === 507) return { ok: false, code: 552, message: "5.2.2 Mailbox unavailable" };
  return { ok: false, code: 451, message: "4.3.0 Temporary delivery failure, please retry later" };
}

/** Corpo JSON atteso da /api/public/inbound-email (stesso formato del Worker attuale). */
export function buildPayload({ to, from, raw, authHeaders = "" }) {
  const full = authHeaders ? Buffer.concat([Buffer.from(authHeaders, "utf8"), raw]) : raw;
  return { to, from, subject: "", text: "", attachments: [], rawMime: full.toString("base64") };
}

/** Rifiuta solo quando il dominio del mittente lo chiede esplicitamente (DMARC p=reject). */
export function shouldRejectForDmarc(dmarc) {
  return dmarc?.status?.result === "fail" && dmarc?.policy === "reject";
}
