/**
 * MAILCRIPTY — "cassetta sicura" per destinatari senza account.
 * Il contenuto è cifrato AES-256-GCM con una chiave derivata (PBKDF2) da un
 * codice usa-e-getta (OTP) + salt del thread. Il server conserva solo hash e
 * ciphertext: senza link + codice non è leggibile.
 */

const subtle = () => {
  if (typeof window === "undefined" || !window.crypto?.subtle) {
    throw new Error("Crittografia non disponibile in questo contesto");
  }
  return window.crypto.subtle;
};

const buf2b64 = (buf: ArrayBuffer | Uint8Array): string => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]!);
  return btoa(binary);
};

const toArrayBuffer = (u: Uint8Array): ArrayBuffer => {
  const out = new ArrayBuffer(u.byteLength);
  new Uint8Array(out).set(u);
  return out;
};

const b642buf = (b64: string): ArrayBuffer =>
  toArrayBuffer(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));

const enc = new TextEncoder();
const dec = new TextDecoder();

const B64URL = (bytes: Uint8Array) =>
  buf2b64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** Token del link (128 bit, url-safe). */
export function generateShareToken(): string {
  return B64URL(window.crypto.getRandomValues(new Uint8Array(24)));
}

const OTP_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Codice di accesso leggibile (8 caratteri, senza caratteri ambigui). */
export function generateOtp(): string {
  const raw = window.crypto.getRandomValues(new Uint8Array(8));
  return Array.from(raw, (n) => OTP_ALPHABET[n % OTP_ALPHABET.length]).join("");
}

export function generateSalt(): string {
  return buf2b64(window.crypto.getRandomValues(new Uint8Array(16)));
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await subtle().digest("SHA-256", toArrayBuffer(enc.encode(value)));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Impronta dell'OTP salvata dal server (mai l'OTP in chiaro). */
export function otpFingerprint(otp: string, salt: string): Promise<string> {
  return sha256Hex(`${normalizeOtp(otp)}::${salt}`);
}

export function tokenFingerprint(token: string): Promise<string> {
  return sha256Hex(`token::${token}`);
}

export function normalizeOtp(otp: string): string {
  return otp.trim().toUpperCase().replace(/\s+/g, "");
}

async function deriveOtpKey(otp: string, salt: string): Promise<CryptoKey> {
  const material = await subtle().importKey(
    "raw",
    toArrayBuffer(enc.encode(normalizeOtp(otp))),
    { name: "PBKDF2" },
    false,
    ["deriveKey"],
  );
  return subtle().deriveKey(
    { name: "PBKDF2", salt: b642buf(salt), iterations: 250_000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/** Chiave per gli allegati del link protetto: stessa derivazione OTP del testo. */
export async function deriveSecureAttachmentKey(otp: string, salt: string): Promise<CryptoKey> {
  return deriveOtpKey(otp, salt);
}

export type SecureBlob = { iv: string; ciphertext: string };

export async function encryptWithOtp(
  plaintext: string,
  otp: string,
  salt: string,
): Promise<SecureBlob> {
  const key = await deriveOtpKey(otp, salt);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await subtle().encrypt(
    { name: "AES-GCM", iv },
    key,
    toArrayBuffer(enc.encode(plaintext)),
  );
  return { iv: buf2b64(iv), ciphertext: buf2b64(ciphertext) };
}

export async function decryptWithOtp(
  blob: SecureBlob,
  otp: string,
  salt: string,
): Promise<string> {
  const key = await deriveOtpKey(otp, salt);
  const plain = await subtle().decrypt(
    { name: "AES-GCM", iv: b642buf(blob.iv) },
    key,
    b642buf(blob.ciphertext),
  );
  return dec.decode(plain);
}

export function secureLink(token: string): string {
  const origin = typeof window === "undefined" ? "https://mailcripty.com" : window.location.origin;
  return `${origin}/sicuro/${token}`;
}
