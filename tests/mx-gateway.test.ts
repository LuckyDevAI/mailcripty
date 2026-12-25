import { describe, expect, it } from "vitest";
// @ts-expect-error modulo JavaScript del gateway, senza dichiarazioni di tipo
import { buildPayload, parseList, parseRewrites, resolveRecipient, shouldRejectForDmarc, smtpReplyForStatus } from "../infra/mx-gateway/lib.mjs";

const config = { acceptDomains: ["mailcripty.com"], rewrites: parseRewrites("mxtest.mailcripty.com=mailcripty.com") };
const euBeforeMxConfig = { acceptDomains: parseList("mailcripty.eu"), rewrites: parseRewrites("mxtest.mailcripty.com=mailcripty.com") };

describe("gateway MX: destinatari", () => {
  it("accetta solo i domini configurati e non fa mai da relay", () => {
    expect(resolveRecipient("Luca@MailCripty.com", config)).toEqual({ ok: true, address: "luca@mailcripty.com" });
    expect(resolveRecipient("qualcuno@gmail.com", config)).toMatchObject({ ok: false, code: 550 });
    expect(resolveRecipient("senza-chiocciola", config)).toMatchObject({ ok: false, code: 501 });
  });

  it("consegna la posta del dominio di prova alla casella reale", () => {
    expect(resolveRecipient("luca@mxtest.mailcripty.com", config)).toEqual({ ok: true, address: "luca@mailcripty.com" });
  });
});

describe("gateway MX: preparazione .eu prima del cambio MX", () => {
  it("accetta @mailcripty.eu, anche con maiuscole, senza riscrittura", () => {
    expect(resolveRecipient("luca@mailcripty.eu", euBeforeMxConfig)).toEqual({ ok: true, address: "luca@mailcripty.eu" });
    expect(resolveRecipient("Luca@MailCripty.EU", euBeforeMxConfig)).toEqual({ ok: true, address: "luca@mailcripty.eu" });
  });

  it("continua a riscrivere mxtest su mailcripty.com", () => {
    expect(resolveRecipient("luca@mxtest.mailcripty.com", euBeforeMxConfig)).toEqual({ ok: true, address: "luca@mailcripty.com" });
  });

  it.each(["luca@mailcripty.com", "luca@sub.mailcripty.eu", "luca@gmail.com"])("rifiuta con 550 il destinatario non autorizzato %s", (address) => {
    expect(resolveRecipient(address, euBeforeMxConfig)).toMatchObject({ ok: false, code: 550 });
  });
});

describe("gateway MX: risposta al mittente", () => {
  it("conferma solo quando l'API ha salvato il messaggio", () => {
    expect(smtpReplyForStatus(200)).toMatchObject({ ok: true, code: 250 });
  });

  it("rifiuta in modo definitivo destinatari inesistenti e messaggi non validi", () => {
    expect(smtpReplyForStatus(404).code).toBe(550);
    expect(smtpReplyForStatus(400).code).toBe(554);
    expect(smtpReplyForStatus(413).code).toBe(552);
    expect(smtpReplyForStatus(507)).toMatchObject({ ok: false, code: 552, message: "5.2.2 Mailbox unavailable" });
  });

  it("chiede di riprovare per ogni esito incerto, così nulla va perso", () => {
    for (const status of [0, 401, 307, 500, 502, 503]) {
      expect(smtpReplyForStatus(status)).toMatchObject({ ok: false, code: 451 });
    }
  });

  it("rifiuta per DMARC solo con esito negativo e politica reject", () => {
    expect(shouldRejectForDmarc({ status: { result: "fail" }, policy: "reject" })).toBe(true);
    expect(shouldRejectForDmarc({ status: { result: "fail" }, policy: "quarantine" })).toBe(false);
    expect(shouldRejectForDmarc({ status: { result: "pass" }, policy: "reject" })).toBe(false);
    expect(shouldRejectForDmarc(undefined)).toBe(false);
  });
});

describe("gateway MX: consegna all'API", () => {
  it("invia il MIME completo in base64 con i risultati di autenticazione in testa", () => {
    const raw = Buffer.from("Subject: Ciao\r\n\r\nTesto\r\n");
    const payload = buildPayload({ to: "luca@mailcripty.com", from: "a@b.it", raw, authHeaders: "Authentication-Results: mx1; spf=pass\r\n" });
    expect(Buffer.from(payload.rawMime, "base64").toString()).toBe("Authentication-Results: mx1; spf=pass\r\nSubject: Ciao\r\n\r\nTesto\r\n");
    expect(payload).toMatchObject({ to: "luca@mailcripty.com", from: "a@b.it", attachments: [] });
  });
});
