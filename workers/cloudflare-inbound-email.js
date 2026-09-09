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

async function readStream(stream, limit = 200000) {
  const reader = stream.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit * 4) break;
    chunks.push(value);
  }
  const merged = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }
  return new TextDecoder().decode(merged).slice(0, limit);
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

function looksLikeBase64(input) {
  const lines = input.trim().split(/\r?\n/).filter((l) => l.trim() !== "");
  if (!lines.length || lines.some((l) => /[ \t]/.test(l))) return false;
  const clean = lines.join("");
  if (clean.length < 32 || clean.length % 4 !== 0) return false;
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) return false;
  return /[a-z]/.test(clean) && /[A-Z]/.test(clean) && /[0-9+/]/.test(clean);
}

function decodeLegacyBody(input) {
  let text = input.trim();
  for (let pass = 0; pass < 3 && looksLikeBase64(text); pass++) {
    try {
      const decoded = decodeBase64(text);
      if (!decoded || decoded === text || decoded.includes("\uFFFD")) break;
      text = decoded.trim();
    } catch {
      break;
    }
  }
  return /<\/?[a-z][\s\S]*>/i.test(text) ? stripHtml(text) : text;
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

/** Estrae il corpo testuale leggibile da un messaggio MIME grezzo. */
function extractText(raw) {
  const normalized = raw.replace(/\r\n/g, "\n");
  const headerEnd = normalized.indexOf("\n\n");
  const topHeaders = headerEnd === -1 ? normalized : normalized.slice(0, headerEnd);
  const body = headerEnd === -1 ? "" : normalized.slice(headerEnd + 2);

  const boundaryMatch = normalized.match(/boundary="?([^";\n]+)"?/i);
  if (!boundaryMatch) {
    const decoded = decodeBody(topHeaders, body);
    return decodeLegacyBody(
      /content-type:\s*text\/html/i.test(topHeaders) ? stripHtml(decoded) : decoded,
    ).trim();
  }

  const parts = body.split(`--${boundaryMatch[1]}`);
  const plain = parts.find((p) => /content-type:\s*text\/plain/i.test(p));
  const html = parts.find((p) => /content-type:\s*text\/html/i.test(p));
  const chosen = plain ?? html;
  if (!chosen) return decodeBody(topHeaders, body).trim();

  const sep = chosen.indexOf("\n\n");
  const partHeaders = sep === -1 ? chosen : chosen.slice(0, sep);
  const content = sep === -1 ? chosen : chosen.slice(sep + 2);
  const decoded = decodeBody(partHeaders, content);
  return decodeLegacyBody(chosen === plain ? decoded : stripHtml(decoded)).trim();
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

export default {
  async email(message, env) {
    const endpoint =
      env.INBOUND_ENDPOINT || "https://mailcripty.com/api/public/inbound-email";

    let text = "";
    try {
      text = extractText(await readStream(message.raw));
    } catch (e) {
      console.error("lettura messaggio fallita", e);
    }

    const payload = {
      to: String(message.to || "").toLowerCase().trim(),
      from: String(message.from || "").toLowerCase().trim(),
      subject: (message.headers.get("subject") || "").slice(0, 300),
      text,
    };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-mailcripty-secret": env.INBOUND_EMAIL_SECRET,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      // Rifiuta il messaggio: il mittente riceve un bounce e nulla va perso.
      const detail = await res.text().catch(() => "");
      console.error("consegna fallita", res.status, detail);
      message.setReject(`Consegna non riuscita (${res.status})`);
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
