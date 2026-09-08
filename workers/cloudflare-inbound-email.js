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

/** Estrae il corpo testuale da un messaggio MIME grezzo (best effort). */
function extractText(raw) {
  const normalized = raw.replace(/\r\n/g, "\n");
  const headerEnd = normalized.indexOf("\n\n");
  const body = headerEnd === -1 ? normalized : normalized.slice(headerEnd + 2);

  const boundaryMatch = normalized.match(/boundary="?([^";\n]+)"?/i);
  if (!boundaryMatch) return body.trim();

  const parts = body.split(`--${boundaryMatch[1]}`);
  const plain = parts.find((p) => /content-type:\s*text\/plain/i.test(p));
  const chosen = plain ?? parts.find((p) => /content-type:\s*text\/html/i.test(p));
  if (!chosen) return body.trim();

  const sep = chosen.indexOf("\n\n");
  const content = sep === -1 ? chosen : chosen.slice(sep + 2);
  return content.replace(/<[^>]+>/g, " ").trim();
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
