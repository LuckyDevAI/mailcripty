import source from "@/data/warrant-canary.json";

export const CANARY_VALID_DAYS = 30;
export const CANARY_REMINDER_DAYS = 7;

/** Chiave pubblica Ed25519 (SPKI, base64). Sta nel codice: chi entra come amministratore non può sostituirla. */
export const CANARY_PUBLIC_KEY: string | null = source.publicKey;
export const CANARY_STATEMENTS: string[] = source.statements;

export type CanaryDeclaration = {
  version: number;
  issuedOn: string;
  expiresOn: string;
  statements: string[];
  payload: string;
  signature: string | null;
};

export function romeToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(now);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function italianDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("it-IT", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
}

/** Testo esatto da firmare: UTF-8 senza BOM, righe chiuse da LF, compresa l'ultima. */
export function canaryPayload(d: Pick<CanaryDeclaration, "version" | "issuedOn" | "expiresOn" | "statements">): string {
  return [
    "MAILCRIPTY WARRANT CANARY",
    `version: ${d.version}`,
    `issued: ${d.issuedOn}`,
    `expires: ${d.expiresOn}`,
    ...d.statements.map((s, i) => `statement-${i + 1}: ${s}`),
    "",
  ].join("\n");
}

function withPayload(d: Omit<CanaryDeclaration, "payload">): CanaryDeclaration {
  return { ...d, payload: canaryPayload(d) };
}

/** Dichiarazione di partenza, precedente all'introduzione delle firme. */
export const INITIAL_CANARY = withPayload({ ...source.declaration, statements: CANARY_STATEMENTS });

export function nextCanary(current: CanaryDeclaration, today: string): CanaryDeclaration {
  return withPayload({
    version: current.version + 1,
    issuedOn: today,
    expiresOn: addDays(today, CANARY_VALID_DAYS),
    statements: CANARY_STATEMENTS,
    signature: null,
  });
}

/** Il giorno della scadenza è ancora valido: il ritardo comincia dal giorno dopo. */
export function canaryOverdue(expiresOn: string, today: string): boolean {
  return today > expiresOn;
}

/** Un promemoria saltato nel suo giorno resta dovuto finché non parte. */
export function dueCanaryReminder(expiresOn: string, today: string): "week" | "due" | null {
  if (today >= expiresOn) return "due";
  return today >= addDays(expiresOn, -CANARY_REMINDER_DAYS) ? "week" : null;
}

export function publicKeyPem(key: string): string {
  return `-----BEGIN PUBLIC KEY-----\n${key}\n-----END PUBLIC KEY-----\n`;
}
