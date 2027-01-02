import {
  ATTACHMENT_CHUNK_BYTES,
  ATTACHMENT_CHUNK_OVERHEAD_BYTES,
} from "@/lib/plan-limits";
import { importPublicKey, unwrapAttachmentKey } from "@/lib/crypto";
import { mlKemKeyOf, wrapContentKey } from "@/lib/hybrid-kem";
import { deriveSecureAttachmentKey } from "@/lib/secureShare";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const asBuffer = (value: ArrayBuffer | Uint8Array): ArrayBuffer => {
  const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
  const out = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(out).set(bytes);
  return out;
};

export const bytesToBase64 = (value: ArrayBuffer | Uint8Array): string => {
  const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
};

export const base64ToBytes = (value: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(value), (c) => c.charCodeAt(0));

const uint32 = (value: number): Uint8Array => {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value, false);
  return out;
};

const join = (...parts: Uint8Array[]): Uint8Array<ArrayBuffer> => {
  const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
};

export function attachmentNonce(prefix: Uint8Array, index: number): Uint8Array<ArrayBuffer> {
  if (prefix.length !== 8 || !Number.isInteger(index) || index < 0 || index > 0xffffffff) {
    throw new Error("Parametri di cifratura non validi");
  }
  return join(prefix, uint32(index));
}

export function attachmentAad(attachmentId: string, index: number, isLast: boolean): Uint8Array<ArrayBuffer> {
  return join(encoder.encode(attachmentId), uint32(index), Uint8Array.of(isLast ? 1 : 0));
}

function metadataAad(attachmentId: string): Uint8Array<ArrayBuffer> {
  return encoder.encode(`mailcripty/attachment/v2/metadata/${attachmentId}`);
}

export type AttachmentCipher = {
  key: CryptoKey;
  keyForRecipient: string | null;
  keyForSender: string | null;
  noncePrefix: string;
};

/** Chiave AES casuale, avvolta per il destinatario e per la copia del mittente. */
export async function createInternalAttachmentCipher(
  recipientPublicKeyJwk: string,
  senderPublicKeyJwk: string | null,
): Promise<AttachmentCipher> {
  const key = await globalThis.crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"],
  );
  const raw = await globalThis.crypto.subtle.exportKey("raw", key);
  const recipient = await importPublicKey(recipientPublicKeyJwk);
  const keyForRecipient = await wrapContentKey(raw, recipient, mlKemKeyOf(recipientPublicKeyJwk));
  const keyForSender = senderPublicKeyJwk
    ? await wrapContentKey(
        raw,
        await importPublicKey(senderPublicKeyJwk),
        mlKemKeyOf(senderPublicKeyJwk),
      )
    : null;
  return {
    key,
    keyForRecipient,
    keyForSender,
    noncePrefix: bytesToBase64(globalThis.crypto.getRandomValues(new Uint8Array(8))),
  };
}

/** Nei link protetti la stessa chiave deriva dal codice e dal salt, senza chiavi RSA dell'ospite. */
export async function createSecureAttachmentCipher(otp: string, salt: string): Promise<AttachmentCipher> {
  return {
    key: await deriveSecureAttachmentKey(otp, salt),
    keyForRecipient: null,
    keyForSender: null,
    noncePrefix: bytesToBase64(globalThis.crypto.getRandomValues(new Uint8Array(8))),
  };
}

export async function importAttachmentKey(raw: ArrayBuffer): Promise<CryptoKey> {
  return globalThis.crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["decrypt"]);
}

export async function openInternalAttachmentKey(
  wrapped: string,
  privateKey: CryptoKey,
): Promise<CryptoKey> {
  return importAttachmentKey(await unwrapAttachmentKey(wrapped, privateKey));
}

export async function encryptAttachmentChunk(
  key: CryptoKey,
  attachmentId: string,
  noncePrefix: string,
  index: number,
  plaintext: ArrayBuffer,
  isLast: boolean,
): Promise<Uint8Array<ArrayBuffer>> {
  const iv = attachmentNonce(base64ToBytes(noncePrefix), index);
  const encrypted = await globalThis.crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: attachmentAad(attachmentId, index, isLast) },
    key,
    plaintext,
  );
  return new Uint8Array(encrypted);
}

export async function decryptAttachmentChunk(
  key: CryptoKey,
  attachmentId: string,
  noncePrefix: string,
  index: number,
  ciphertext: ArrayBuffer,
  isLast: boolean,
): Promise<ArrayBuffer> {
  const iv = attachmentNonce(base64ToBytes(noncePrefix), index);
  return globalThis.crypto.subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: attachmentAad(attachmentId, index, isLast) },
    key,
    ciphertext,
  );
}

export type AttachmentMetadata = { name: string; mime: string; size: number };
export type EncryptedAttachmentMetadata = { iv: string; ciphertext: string };

export async function encryptAttachmentMetadata(
  key: CryptoKey,
  attachmentId: string,
  metadata: AttachmentMetadata,
): Promise<EncryptedAttachmentMetadata> {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await globalThis.crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: metadataAad(attachmentId) },
    key,
    asBuffer(encoder.encode(JSON.stringify(metadata))),
  );
  return { iv: bytesToBase64(iv), ciphertext: bytesToBase64(ciphertext) };
}

export async function decryptAttachmentMetadata(
  key: CryptoKey,
  attachmentId: string,
  metadata: EncryptedAttachmentMetadata,
): Promise<AttachmentMetadata> {
  const plaintext = await globalThis.crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: base64ToBytes(metadata.iv),
      additionalData: metadataAad(attachmentId),
    },
    key,
    asBuffer(base64ToBytes(metadata.ciphertext)),
  );
  const parsed = JSON.parse(decoder.decode(plaintext)) as Partial<AttachmentMetadata>;
  if (
    typeof parsed.name !== "string" || parsed.name.length < 1 || parsed.name.length > 255 ||
    typeof parsed.mime !== "string" || parsed.mime.length > 255 ||
    typeof parsed.size !== "number" || !Number.isSafeInteger(parsed.size) || parsed.size < 0
  ) throw new Error("Metadati allegato non validi");
  return { name: parsed.name, mime: parsed.mime, size: parsed.size };
}

/** Intervallo del blocco cifrato, comprensivo del tag GCM di 16 byte. */
export function encryptedChunkRange(
  encryptedSize: number,
  chunkCount: number,
  index: number,
): { start: number; end: number } {
  const plainSize = encryptedSize - chunkCount * ATTACHMENT_CHUNK_OVERHEAD_BYTES;
  if (
    !Number.isSafeInteger(encryptedSize) || !Number.isSafeInteger(chunkCount) || chunkCount < 1 ||
    !Number.isInteger(index) || index < 0 || index >= chunkCount || plainSize < 0
  ) throw new Error("Blocco allegato non valido");
  const start = index * (ATTACHMENT_CHUNK_BYTES + ATTACHMENT_CHUNK_OVERHEAD_BYTES);
  const plainLength = Math.min(
    ATTACHMENT_CHUNK_BYTES,
    Math.max(0, plainSize - index * ATTACHMENT_CHUNK_BYTES),
  );
  return { start, end: start + plainLength + ATTACHMENT_CHUNK_OVERHEAD_BYTES - 1 };
}
