/**
 * Cloudflare Email Worker per MailCripty.
 *
 * Riceve la posta in entrata su @mailcripty.com e la consegna all'endpoint
 * https://mailcripty.com/api/public/inbound-email
 *
 * Variabili richieste nel Worker (Settings -> Variables):
 *   INBOUND_EMAIL_SECRET  (stesso valore del secret del progetto)
 *   INBOUND_ENDPOINT      (opzionale, default https://mailcripty.com/api/public/inbound-email)
 */

async function readStreamBytes(stream, limit = 36_000_000) {
  const reader = stream.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) throw new Error("messaggio oltre il limite di 36 MB");
    chunks.push(value);
  }
  const merged = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }
  return merged;
}

function bytesToBase64(bytes) {
  let result = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    result += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(result);
}

/** Decodifica quoted-printable (=XX e soft break). */
function decodeQuotedPrintable(input) {
  const joined = input.replace(/=\r?\n/g, "");
  const bytes = [];
  for (let i = 0; i < joined.length; i++) {
    if (joined[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(joined.slice(i + 1, i + 3))) {
      bytes.push(parseInt(joined.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(joined.charCodeAt(i) & 0xff);
    }
  }
  return new TextDecoder("utf-8").decode(new Uint8Array(bytes));
}

/** Decodifica base64 in testo UTF-8. */
function decodeBase64(input) {
  const clean = input.replace(/\s+/g, "");
  if (!clean) return "";
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) return input;
  const bin = atob(clean.padEnd(Math.ceil(clean.length / 4) * 4, "="));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder("utf-8").decode(bytes);
}

/** Applica la codifica dichiarata nell'header Content-Transfer-Encoding. */
function decodeBody(headers, body) {
  const enc = (headers.match(/content-transfer-encoding:\s*([^\s;]+)/i)?.[1] || "").toLowerCase();
  try {
    if (enc === "base64") return decodeBase64(body);
    if (enc === "quoted-printable") return decodeQuotedPrintable(body);
  } catch (e) {
    console.error("decodifica corpo fallita", e);
  }
  return body;
}

const stripHtml = (s) =>
  s
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(
      /<a\b[^>]*href\s*=\s*["']?(https?:\/\/[^"'\s>]+)["']?[^>]*>([\s\S]*?)<\/a>/gi,
      (_m, href, inner) => {
        const label = String(inner).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
        return !label || label === href ? ` ${href} ` : ` ${label}: ${href} `;
      },
    )
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")

    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n");

/** Divide headers e corpo di una sezione MIME. */
function splitSection(section) {
  const sep = section.indexOf("\n\n");
  if (sep === -1) return { headers: section, body: "" };
  return { headers: section.slice(0, sep), body: section.slice(sep + 2) };
}

/** Restituisce il boundary dichiarato negli header della sezione, se presente. */
function boundaryOf(headers) {
  const match = headers.match(/boundary\s*=\s*"([^"]+)"|boundary\s*=\s*([^;\s]+)/i);
  return match ? (match[1] ?? match[2] ?? "").trim() : null;
}

/**
 * Analizza ricorsivamente una sezione MIME e restituisce il testo leggibile.
 * Gestisce multipart annidati (mixed dentro alternative) e ignora gli allegati.
 */
function readSection(headers, body, depth = 0) {
  if (depth > 6) return { text: "", htmlWithLink: false };
  const contentType = (headers.match(/content-type:\s*([^;\n]+)/i)?.[1] || "text/plain")
    .trim()
    .toLowerCase();
  const disposition = (headers.match(/content-disposition:\s*([^;\n]+)/i)?.[1] || "")
    .trim()
    .toLowerCase();

  if (contentType.startsWith("multipart/")) {
    const boundary = boundaryOf(headers);
    if (!boundary) return { text: "", htmlWithLink: false };
    const chunks = body.split(`--${boundary}`).slice(1);
    const results = [];
    for (const chunk of chunks) {
      if (chunk.startsWith("--")) break; // boundary di chiusura
      const part = splitSection(chunk.replace(/^\n/, ""));
      const result = readSection(part.headers, part.body, depth + 1);
      if (result.text) results.push(result);
    }
    if (results.length === 0) return { text: "", htmlWithLink: false };
    // Preferisci l'HTML quando contiene link che la versione testuale può omettere.
    if (contentType.startsWith("multipart/alternative")) {
      return results.find((part) => part.htmlWithLink) || results[0];
    }
    return {
      text: results.map((part) => part.text).join("\n\n"),
      htmlWithLink: results.some((part) => part.htmlWithLink),
    };
  }

  // Gli allegati non fanno parte del corpo leggibile.
  if (disposition === "attachment") return { text: "", htmlWithLink: false };
  if (/(?:^|;)\s*(?:file)?name\s*=/i.test(headers) && !contentType.startsWith("text/")) {
    return { text: "", htmlWithLink: false };
  }
  if (!contentType.startsWith("text/")) return { text: "", htmlWithLink: false };

  const decoded = decodeBody(headers, body);
  const isHtml = contentType.startsWith("text/html");
  const text = (isHtml ? stripHtml(decoded) : decoded).trim();
  return { text, htmlWithLink: isHtml && /https?:\/\//i.test(text) };
}

/** Decodifica un nome file RFC 2047 / RFC 2231 in modo tollerante. */
function decodeFilename(value) {
  let v = String(value || "").trim().replace(/^"|"$/g, "");
  const rfc2231 = v.match(/^[^']*'[^']*'(.*)$/);
  if (rfc2231) {
    try { return decodeURIComponent(rfc2231[1]); } catch { return rfc2231[1]; }
  }
  return v.replace(/=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g, (_m, _cs, enc, data) => {
    try {
      if (enc.toUpperCase() === "B") {
        const bin = atob(data);
        return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
      }
      return decodeQuotedPrintable(data.replace(/_/g, " "));
    } catch { return data; }
  });
}

/** Raccoglie ricorsivamente gli allegati (base64) di una sezione MIME. */
function collectAttachments(headers, body, out, depth = 0) {
  // Uno oltre il limite di 20: il server vede il superamento e rifiuta (413) invece di ricevere un elenco tagliato.
  if (depth > 8 || out.length > 20) return;
  const unfolded = headers.replace(/\n[ \t]+/g, " ");
  const contentType = (unfolded.match(/content-type:\s*([^;\n]+)/i)?.[1] || "text/plain").trim().toLowerCase();
  if (contentType.startsWith("multipart/")) {
    const boundary = boundaryOf(unfolded);
    if (!boundary) return;
    for (const chunk of body.split(`--${boundary}`).slice(1)) {
      if (chunk.startsWith("--")) break;
      const part = splitSection(chunk.replace(/^\n/, ""));
      collectAttachments(part.headers, part.body, out, depth + 1);
    }
    return;
  }
  const disposition = (unfolded.match(/content-disposition:\s*([^;\n]+)/i)?.[1] || "").trim().toLowerCase();
  const nameMatch =
    unfolded.match(/filename\*\s*=\s*("?)([^";\n]+)\1/i) ||
    unfolded.match(/filename\s*=\s*("?)([^";\n]+)\1/i) ||
    unfolded.match(/[^e]name\s*=\s*("?)([^";\n]+)\1/i);
  const isAttachment = disposition === "attachment" || (nameMatch && !contentType.startsWith("text/plain") && !contentType.startsWith("text/html")) || (disposition === "inline" && nameMatch);
  if (!isAttachment) return;
  const enc = (unfolded.match(/content-transfer-encoding:\s*([^\s;]+)/i)?.[1] || "").toLowerCase();
  let data;
  if (enc === "base64") {
    data = body.replace(/[^A-Za-z0-9+/=]/g, "");
  } else {
    const text = enc === "quoted-printable" ? decodeQuotedPrintable(body) : body;
    const bytes = new TextEncoder().encode(text);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    data = btoa(bin);
  }
  if (!data) return;
  out.push({
    filename: decodeFilename(nameMatch ? nameMatch[2] : "allegato").slice(0, 200) || "allegato",
    mime: contentType || "application/octet-stream",
    data,
  });
}

function extractAttachments(raw) {
  const normalized = raw.replace(/\r\n/g, "\n");
  const { headers, body } = splitSection(normalized);
  const out = [];
  try { collectAttachments(headers, body, out); } catch (e) { console.error("allegati", e); }
  return out;
}

/** Estrae il corpo testuale leggibile da un messaggio MIME grezzo. */
function extractText(raw) {
  const normalized = raw.replace(/\r\n/g, "\n");
  const { headers, body } = splitSection(normalized);
  const result = readSection(headers, body);
  if (result.text) return result.text;
  // Fallback: nessuna sezione testuale riconosciuta.
  return decodeBody(headers, body).trim();
}



/** Costruisce un messaggio MIME grezzo per la risposta automatica. */
function buildRaw({ from, to, subject, text, inReplyTo }) {
  const lines = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="utf-8"',
    "Auto-Submitted: auto-replied",
    `Message-ID: <${crypto.randomUUID()}@mailcripty.com>`,
  ];
  if (inReplyTo) {
    lines.push(`In-Reply-To: ${inReplyTo}`, `References: ${inReplyTo}`);
  }
  return `${lines.join("\r\n")}\r\n\r\n${text}\r\n`;
}

/** Evita loop: non rispondere a bounce, mailing list o altre auto-risposte. */
function isAutoLoop(message) {
  const from = String(message.from || "").toLowerCase();
  if (!from || from.startsWith("noreply@") || from.startsWith("no-reply@")) return true;
  if (from.startsWith("mailer-daemon@") || from.startsWith("postmaster@")) return true;
  const h = message.headers;
  return Boolean(
    h.get("auto-submitted") && h.get("auto-submitted") !== "no" ||
      h.get("list-id") ||
      h.get("list-unsubscribe") ||
      h.get("precedence"),
  );
}

/** Attese tra un tentativo e il successivo: due ritentativi dopo il primo invio. */
const RETRY_WAITS_MS = [1500, 4000];

/** Guasti temporanei dell'API: 429 e 5xx, tranne 507 (casella non disponibile). */
const isRetryable = (status) => status === 429 || (status >= 500 && status !== 507);

/**
 * Consegna all'API riprovando sui guasti temporanei. L'API riconosce i doppioni
 * dall'impronta del messaggio, quindi ripetere la stessa consegna non crea copie.
 */
async function postWithRetry(endpoint, secret, body) {
  let status = 0;
  let detail = "";
  for (let attempt = 0; attempt <= RETRY_WAITS_MS.length; attempt++) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, RETRY_WAITS_MS[attempt - 1]));
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", "x-mailcripty-secret": secret },
        body,
        signal: AbortSignal.timeout(90_000),
      });
      status = res.status;
      detail = res.ok ? "" : await res.text().catch(() => "");
      if (res.ok || !isRetryable(status)) break;
    } catch (e) {
      status = 0;
      detail = e instanceof Error ? e.name : "errore di rete";
    }
    console.error("tentativo di consegna fallito", attempt + 1, status);
  }
  return { ok: status >= 200 && status < 300, status, detail };
}

export default {
  async email(message, env) {
    const endpoint =
      env.INBOUND_ENDPOINT || "https://mailcripty.com/api/public/inbound-email";

    // Se il messaggio non si riesce a leggere, lo si rifiuta: non si invia mai
    // all'API un contenuto vuoto che diventerebbe un'email vuota in casella.
    let rawBytes;
    try {
      rawBytes = await readStreamBytes(message.raw);
    } catch (e) {
      console.error("lettura messaggio fallita", e);
      message.setReject(
        e instanceof Error && e.message.includes("oltre il limite")
          ? "Messaggio troppo grande (oltre 36 MB)"
          : "Messaggio non leggibile",
      );
      return;
    }
    if (rawBytes.length === 0) {
      message.setReject("Messaggio non leggibile");
      return;
    }
    // Il server rianalizza il MIME completo con un parser dedicato. Questo
    // evita di perdere allegati con boundary, nomi o codifiche non standard.
    const rawMime = bytesToBase64(rawBytes);
    // Testo e allegati qui sotto sono solo un ripiego: se questa lettura
    // semplificata fallisce, il MIME completo arriva comunque al server.
    let text = "";
    let attachments = [];
    try {
      const raw = new TextDecoder().decode(rawBytes);
      text = extractText(raw).slice(0, 200000);
      attachments = extractAttachments(raw);
    } catch (e) {
      console.error("lettura semplificata fallita", e);
    }

    const payload = {
      to: String(message.to || "").toLowerCase().trim(),
      from: String(message.from || "").toLowerCase().trim(),
      subject: (message.headers.get("subject") || "").slice(0, 300),
      text,
      attachments,
      rawMime,
      messageId: (message.headers.get("message-id") || "").slice(0, 998),
    };

    const res = await postWithRetry(endpoint, env.INBOUND_EMAIL_SECRET, JSON.stringify(payload));

    if (!res.ok) {
      // Guasto persistente o rifiuto definitivo: il mittente riceve un bounce e nulla va perso in silenzio.
      console.error("consegna fallita", res.status, res.detail);
      message.setReject(
        res.status === 507
          ? "Casella del destinatario non disponibile (507)"
          : res.status === 413
            ? "Messaggio rifiutato: allegati oltre 25 MB o piu di 20 file (413)"
            : `Consegna non riuscita (${res.status})`,
      );
      return;
    }

    // Risposta automatica (attiva solo con AUTO_REPLY = "true" nel Worker).
    if (env.AUTO_REPLY !== "true" || isAutoLoop(message)) return;

    try {
      const { EmailMessage } = await import("cloudflare:email");
      const from = env.AUTO_REPLY_FROM || "noreply@mailcripty.com";
      const raw = buildRaw({
        from,
        to: message.from,
        subject: `Re: ${payload.subject || "il tuo messaggio"}`.slice(0, 300),
        text:
          env.AUTO_REPLY_TEXT ||
          "Abbiamo ricevuto la tua email. Ti risponderemo al piu presto.\n\nMailCripty",
        inReplyTo: message.headers.get("message-id"),
      });
      await message.reply(new EmailMessage(from, message.from, raw));
    } catch (e) {
      console.error("risposta automatica fallita", e);
    }
  },
};
