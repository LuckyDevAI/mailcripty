// Gateway SMTP in ingresso per MailCripty.
// Riceve la posta sulla porta 25, la tiene solo in memoria, la consegna via HTTPS
// all'API dell'app e risponde 250 al mittente soltanto dopo la conferma dell'API.
// Nessun messaggio, oggetto o corpo viene scritto su disco o nei log.

import { readFileSync } from "node:fs";
import { SMTPServer } from "smtp-server";
import { authenticate } from "mailauth";
import {
  buildPayload,
  parseList,
  parseRewrites,
  resolveRecipient,
  shouldRejectForDmarc,
  smtpReplyForStatus,
} from "./lib.mjs";

const env = process.env;
const config = {
  endpoint: env.INBOUND_ENDPOINT || "https://mailcripty.com/api/public/inbound-email",
  secret: env.INBOUND_EMAIL_SECRET || "",
  hostname: env.MX_HOSTNAME || "mx1.mailcripty.com",
  port: Number(env.PORT || 2525),
  acceptDomains: parseList(env.ACCEPT_DOMAINS),
  rewrites: parseRewrites(env.REWRITE_DOMAINS),
  keyFile: env.TLS_KEY_FILE || "",
  certFile: env.TLS_CERT_FILE || "",
  maxBytes: Number(env.MAX_MESSAGE_BYTES || 25 * 1024 * 1024),
  maxClients: Number(env.MAX_CLIENTS || 50),
  deliveryTimeoutMs: Number(env.DELIVERY_TIMEOUT_MS || 60_000),
  enforceDmarc: env.ENFORCE_DMARC !== "false",
  logAddresses: env.LOG_ADDRESSES === "true",
};

if (!config.secret) {
  console.error("INBOUND_EMAIL_SECRET mancante: il gateway non parte.");
  process.exit(1);
}
if (config.acceptDomains.length === 0 && config.rewrites.size === 0) {
  console.error("ACCEPT_DOMAINS o REWRITE_DOMAINS mancanti: nessun dominio da ricevere.");
  process.exit(1);
}

const domainOf = (address) => String(address || "").split("@").pop() || "-";
const shown = (address) => (config.logAddresses ? address || "<>" : `*@${domainOf(address)}`);
const log = (event, fields = {}) =>
  console.log(JSON.stringify({ time: new Date().toISOString(), event, ...fields }));

const smtpError = (code, message) => Object.assign(new Error(message), { responseCode: code });

function readTls() {
  if (!config.keyFile || !config.certFile) return null;
  return { key: readFileSync(config.keyFile), cert: readFileSync(config.certFile) };
}

async function deliver(payload) {
  try {
    const res = await fetch(config.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", "x-mailcripty-secret": config.secret },
      body: JSON.stringify(payload),
      redirect: "error",
      signal: AbortSignal.timeout(config.deliveryTimeoutMs),
    });
    await res.arrayBuffer().catch(() => undefined);
    return res.status;
  } catch (error) {
    log("api_unreachable", { reason: error instanceof Error ? error.name : "error" });
    return 0;
  }
}

const tls = readTls();
if (!tls) log("tls_warning", { detail: "nessun certificato configurato: STARTTLS con certificato provvisorio" });

const server = new SMTPServer({
  name: config.hostname,
  banner: "MailCripty MX",
  ...(tls ?? {}),
  minVersion: "TLSv1.2",
  secure: false,
  authOptional: true,
  disabledCommands: ["AUTH"],
  size: config.maxBytes,
  maxClients: config.maxClients,
  socketTimeout: 120_000,
  closeTimeout: 30_000,
  logger: false,

  onRcptTo(address, session, callback) {
    // Un destinatario per transazione: ogni consegna ha un esito proprio e il
    // mittente riprova da solo gli altri destinatari.
    if (session.envelope.rcptTo.length >= 1) {
      return callback(smtpError(452, "4.5.3 One recipient per transaction, please retry the others"));
    }
    const result = resolveRecipient(address.address, config);
    if (!result.ok) return callback(smtpError(result.code, result.message));
    session.mailcriptyRecipient = result.address;
    callback();
  },

  onData(stream, session, callback) {
    const chunks = [];
    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("error", () => callback(smtpError(451, "4.3.0 Error while receiving the message")));
    stream.on("end", async () => {
      const to = session.mailcriptyRecipient;
      const from = String(session.envelope.mailFrom?.address || "").toLowerCase();
      const base = { ip: session.remoteAddress, tls: Boolean(session.secure), from: shown(from), to: shown(to) };
      try {
        if (stream.sizeExceeded) {
          log("rejected", { ...base, reason: "too_large" });
          return callback(smtpError(552, "5.3.4 Message too large"));
        }
        const raw = Buffer.concat(chunks);
        chunks.length = 0;

        let authHeaders = "";
        try {
          const auth = await authenticate(raw, {
            ip: session.remoteAddress,
            helo: session.hostNameAppearsAs,
            sender: from,
            mta: config.hostname,
            disableBimi: true,
          });
          if (config.enforceDmarc && shouldRejectForDmarc(auth.dmarc)) {
            log("rejected", { ...base, reason: "dmarc_reject" });
            return callback(smtpError(550, "5.7.1 Message rejected by the sender domain's DMARC policy"));
          }
          authHeaders = auth.headers || "";
        } catch {
          // Un controllo non riuscito (es. DNS irraggiungibile) non blocca la consegna.
          log("auth_check_failed", base);
        }

        const status = await deliver(buildPayload({ to, from, raw, authHeaders }));
        const reply = smtpReplyForStatus(status);
        log(reply.ok ? "delivered" : "not_delivered", { ...base, bytes: raw.length, api: status, smtp: reply.code });
        if (reply.ok) return callback(null, reply.message);
        return callback(smtpError(reply.code, reply.message));
      } catch {
        log("internal_error", base);
        return callback(smtpError(451, "4.3.0 Temporary failure, please retry later"));
      }
    });
  },
});

server.on("error", (error) => log("server_error", { reason: error.code || error.name }));

// SIGHUP: ricarica il certificato dopo il rinnovo, senza interrompere il servizio.
process.on("SIGHUP", () => {
  try {
    const next = readTls();
    if (next) {
      server.updateSecureContext(next);
      log("tls_reloaded");
    }
  } catch {
    log("tls_reload_failed");
  }
});
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}

server.listen(config.port, () =>
  log("listening", {
    port: config.port,
    hostname: config.hostname,
    domains: config.acceptDomains,
    testDomains: [...config.rewrites.keys()],
    endpoint: config.endpoint,
  }),
);
