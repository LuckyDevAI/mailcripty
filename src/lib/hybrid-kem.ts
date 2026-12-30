/**
 * MAILCRIPTY — protezione ibrida delle chiavi dei contenuti: RSA-OAEP + ML-KEM-768 (FIPS 203).
 *
 * La chiave AES del contenuto è chiusa con una chiave derivata da DUE segreti indipendenti,
 * uno consegnato con RSA-OAEP e uno con ML-KEM. Per aprirla servono entrambi: resta protetta
 * finché almeno uno dei due algoritmi regge, anche contro un futuro computer quantistico.
 *
 * Formato: `v3.<rsa>.<ml-kem>.<chiave cifrata>` in base64. Senza chiave ML-KEM del destinatario
 * resta il formato precedente (solo RSA-OAEP, base64 senza prefisso).
 */
import { ml_kem768 } from "@noble/post-quantum/ml-kem.js";

const PUBLIC_KEY_BYTES = 1184;
const CIPHERTEXT_BYTES = 1088;
const SEED_BYTES = 64;
const PREFIX = "v3.";
const INFO = "mailcripty/hybrid-key/v3/RSA-OAEP-256+ML-KEM-768";

type HybridSecret = { publicKey: Uint8Array; secretKey: Uint8Array };

/** Parte ML-KEM delle chiavi private aperte in questa sessione: vive solo in memoria. */
const secrets = new WeakMap<CryptoKey, HybridSecret>();

const toBase64 = (bytes: Uint8Array): string => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
};
const fromBase64 = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

function sized(value: unknown, bytes: number, message: string): Uint8Array<ArrayBuffer> {
  let out: Uint8Array<ArrayBuffer> | null = null;
  try {
    if (typeof value === "string") out = fromBase64(value);
  } catch {
    /* base64 non valido */
  }
  if (out?.length !== bytes) throw new Error(message);
  return out;
}

const join = (...parts: Uint8Array[]): Uint8Array<ArrayBuffer> => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};

const keysOf = (seed: unknown): HybridSecret =>
  ml_kem768.keygen(sized(seed, SEED_BYTES, "Chiave privata ML-KEM non valida"));

/** Nuovo seme casuale, indipendente dalla chiave RSA. */
export const generateMlKemSeed = (): string =>
  toBase64(globalThis.crypto.getRandomValues(new Uint8Array(SEED_BYTES)));

export const mlKemPublicKey = (seed: unknown): string => toBase64(keysOf(seed).publicKey);

/** Rende disponibile la parte ML-KEM insieme alla chiave RSA di sessione. */
export function attachMlKem(privateKey: CryptoKey, seed: unknown): void {
  secrets.set(privateKey, keysOf(seed));
}

/** Chiave pubblica ML-KEM di un JWK: assente = solo RSA; presente ma alterata = errore. */
export function mlKemKeyOf(publicKeyJwk: string): string | null {
  const value = (JSON.parse(publicKeyJwk) as { mlkem768?: unknown }).mlkem768;
  if (value === undefined) return null;
  sized(value, PUBLIC_KEY_BYTES, "Chiave pubblica ML-KEM non valida");
  return value as string;
}

export const isHybridKey = (wrapped: string): boolean => wrapped.startsWith(PREFIX);

/** Chiave monouso ricavata dai due segreti e legata a destinatario e testi cifrati usati. */
async function wrappingKey(
  kemSecret: Uint8Array,
  rsaSecret: Uint8Array,
  publicKey: Uint8Array,
  kemCiphertext: Uint8Array,
  rsaCiphertext: Uint8Array,
): Promise<CryptoKey> {
  const subtle = globalThis.crypto.subtle;
  const salt = await subtle.digest("SHA-256", join(publicKey, kemCiphertext, rsaCiphertext));
  const ikm = await subtle.importKey("raw", join(kemSecret, rsaSecret), "HKDF", false, ["deriveKey"]);
  return subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt, info: new TextEncoder().encode(INFO) },
    ikm,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

// La chiave di avvolgimento è usata una sola volta: l'IV può essere fisso.
const gcm = (): AesGcmParams => ({ name: "AES-GCM", iv: new Uint8Array(12) });

/** Chiude la chiave AES di un contenuto per un destinatario. */
export async function wrapContentKey(
  rawKey: ArrayBuffer,
  rsaPublicKey: CryptoKey,
  mlKemPublic: string | null,
): Promise<string> {
  const subtle = globalThis.crypto.subtle;
  if (!mlKemPublic) {
    return toBase64(new Uint8Array(await subtle.encrypt({ name: "RSA-OAEP" }, rsaPublicKey, rawKey)));
  }
  const publicKey = sized(mlKemPublic, PUBLIC_KEY_BYTES, "Chiave pubblica ML-KEM non valida");
  const kem = ml_kem768.encapsulate(publicKey);
  const rsaSecret = globalThis.crypto.getRandomValues(new Uint8Array(32));
  const rsa = new Uint8Array(await subtle.encrypt({ name: "RSA-OAEP" }, rsaPublicKey, rsaSecret));
  const key = await wrappingKey(kem.sharedSecret, rsaSecret, publicKey, kem.cipherText, rsa);
  const wrapped = new Uint8Array(await subtle.encrypt(gcm(), key, rawKey));
  return PREFIX + [rsa, kem.cipherText, wrapped].map(toBase64).join(".");
}

/** Riapre la chiave AES: formato ibrido v3 oppure solo RSA-OAEP dei contenuti precedenti. */
export async function unwrapContentKey(wrapped: string, privateKey: CryptoKey): Promise<ArrayBuffer> {
  const subtle = globalThis.crypto.subtle;
  if (!isHybridKey(wrapped)) {
    return subtle.decrypt({ name: "RSA-OAEP" }, privateKey, fromBase64(wrapped));
  }
  const parts = wrapped.slice(PREFIX.length).split(".");
  if (parts.length !== 3) throw new Error("Busta ibrida non valida");
  const secret = secrets.get(privateKey);
  if (!secret) throw new Error("Questa chiave privata non contiene la parte ML-KEM");
  const rsa = fromBase64(parts[0]!);
  const kemCiphertext = sized(parts[1], CIPHERTEXT_BYTES, "Busta ibrida non valida");
  const rsaSecret = new Uint8Array(await subtle.decrypt({ name: "RSA-OAEP" }, privateKey, rsa));
  const kemSecret = ml_kem768.decapsulate(kemCiphertext, secret.secretKey);
  const key = await wrappingKey(kemSecret, rsaSecret, secret.publicKey, kemCiphertext, rsa);
  return subtle.decrypt(gcm(), key, fromBase64(parts[2]!));
}
