// Cifratura dei messaggi chat: un'unica chiave AES-256-GCM per messaggio,
// protetta sia per il destinatario sia per il mittente (RSA-OAEP + ML-KEM-768, vedi hybrid-kem.ts).
import { importPublicKey } from "./crypto";
import { mlKemKeyOf, unwrapContentKey, wrapContentKey } from "./hybrid-kem";

const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (buf: ArrayBuffer | Uint8Array) => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
};
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export type ChatCipher = { iv: string; ciphertext: string; key_for_recipient: string; key_for_sender: string };

export async function encryptChat(text: string, recipientJwk: string, senderJwk: string): Promise<ChatCipher> {
  const subtle = window.crypto.subtle;
  const aes = await subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const ct = await subtle.encrypt({ name: "AES-GCM", iv }, aes, enc.encode(text));
  const raw = await subtle.exportKey("raw", aes);
  const [rk, sk] = await Promise.all(
    [recipientJwk, senderJwk].map(async (jwk) => wrapContentKey(raw, await importPublicKey(jwk), mlKemKeyOf(jwk))),
  );
  return { iv: b64(iv), ciphertext: b64(ct), key_for_recipient: rk!, key_for_sender: sk! };
}

export async function decryptChat(iv: string, ciphertext: string, wrappedKey: string, privateKey: CryptoKey): Promise<string> {
  const subtle = window.crypto.subtle;
  const raw = await unwrapContentKey(wrappedKey, privateKey);
  const aes = await subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["decrypt"]);
  const pt = await subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) }, aes, unb64(ciphertext));
  return dec.decode(pt);
}

export const CHAT_TIMERS = [
  { label: "Mai", ms: 0 },
  { label: "1 ora", ms: 3600_000 },
  { label: "24 ore", ms: 86_400_000 },
  { label: "7 giorni", ms: 604_800_000 },
  { label: "1 mese", ms: 2_592_000_000 },
  { label: "3 mesi", ms: 7_776_000_000 },
  { label: "1 anno", ms: 31_536_000_000 },
] as const;

export function isChatId(q: string) {
  return /^05[0-9a-f]{64}$/i.test(q.trim());
}
