import { supabase } from "@/integrations/supabase/client";
import { decryptBytes } from "@/lib/crypto";
import {
  beginDirectAttachment,
  completeDirectAttachment,
  beginSecureAttachment,
  completeSecureAttachment,
} from "@/lib/direct-attachments.functions";
import { withSharedKeys } from "@/lib/shared-alias-keys";
import { attachmentObjectKey } from "@/lib/attachment-storage";
import { BLOCKED_ATTACHMENT_MESSAGE, isBlockedAttachment, looksExecutable, safeAttachmentMime } from "@/lib/attachment-policy";
import {
  MAX_ATTACHMENT_COUNT,
  PLAN_LIMITS,
  ATTACHMENT_CHUNK_BYTES,
} from "@/lib/plan-limits";
import {
  createInternalAttachmentCipher,
  createSecureAttachmentCipher,
  decryptAttachmentChunk,
  decryptAttachmentMetadata as decryptChunkMetadata,
  encryptAttachmentChunk,
  encryptAttachmentMetadata,
  openInternalAttachmentKey,
  type AttachmentCipher,
} from "@/lib/attachment-chunks";

export { MAX_ATTACHMENT_COUNT };
export const MAX_ATTACHMENTS_BYTES = PLAN_LIMITS.pro.encryptedAttachmentBytes;

export type AttachmentRow = {
  id: string;
  message_id: string | null;
  owner_id: string;
  recipient_id: string | null;
  storage_path: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  iv: string;
  key_for_recipient: string | null;
  key_for_sender: string | null;
  content_id?: string | null;
  encryption_version?: number | null;
  cipher_id?: string | null;
  encrypted_metadata?: string | null;
  nonce_prefix?: string | null;
  chunk_count?: number | null;
  plain_size_bytes?: number | null;
  expires_at?: string | null;
};

export type SecureAttachmentRow = {
  id: string;
  size_bytes: number;
  plain_size_bytes: number;
  iv: string;
  encrypted_metadata: string;
  nonce_prefix: string;
  chunk_count: number;
  expires_at: string;
  created_at: string;
  filename?: string;
  mime_type?: string;
};

type UploadPart = { partNumber: number; etag: string };
type BeginUpload = {
  attachmentId: string;
  uploadId: string;
  partCount: number;
  uploads: { partNumber: number; url: string }[];
};

async function uploadChunks(file: File, begin: BeginUpload, cipher: AttachmentCipher): Promise<UploadPart[]> {
  const parts: UploadPart[] = [];
  for (let index = 0; index < begin.partCount; index += 1) {
    const start = index * ATTACHMENT_CHUNK_BYTES;
    const end = Math.min(file.size, start + ATTACHMENT_CHUNK_BYTES);
    const plaintext = await file.slice(start, end).arrayBuffer();
    const encrypted = await encryptAttachmentChunk(
      cipher.key,
      begin.attachmentId,
      cipher.noncePrefix,
      index,
      plaintext,
      index === begin.partCount - 1,
    );
    const target = begin.uploads[index];
    if (!target) throw new Error("Parte di caricamento mancante");
    const response = await fetch(target.url, {
      method: "PUT",
      body: encrypted,
      headers: { "Content-Type": "application/octet-stream" },
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
    });
    const etag = response.headers.get("ETag");
    if (!response.ok || !etag) throw new Error("Caricamento di una parte non riuscito");
    parts.push({ partNumber: target.partNumber, etag });
  }
  return parts;
}

async function checkFile(file: File): Promise<string | null> {
  if (isBlockedAttachment(file.name, file.type)) return BLOCKED_ATTACHMENT_MESSAGE;
  const head = await file.slice(0, 4096).arrayBuffer();
  return looksExecutable(head) ? BLOCKED_ATTACHMENT_MESSAGE : null;
}

/** Cifra un file nel browser e lo carica direttamente su Hetzner a blocchi da 5 MB. */
export async function uploadEncryptedAttachment(params: {
  file: File;
  userId: string;
  messageId: string;
  recipientId: string | null;
  recipientPublicKeyJwk: string | null;
  senderPublicKeyJwk: string | null;
}): Promise<{ error: string | null }> {
  const { file, messageId, recipientId, recipientPublicKeyJwk, senderPublicKeyJwk } = params;
  if (!recipientPublicKeyJwk) return { error: "Nessuna chiave pubblica disponibile per cifrare il file" };
  const blocked = await checkFile(file);
  if (blocked) return { error: blocked };
  try {
    const begin = await beginDirectAttachment({ data: { messageId, recipientId, sizeBytes: file.size } });
    const cipher = await createInternalAttachmentCipher(recipientPublicKeyJwk, senderPublicKeyJwk);
    const metadata = await encryptAttachmentMetadata(cipher.key, begin.attachmentId, {
      name: file.name,
      mime: safeAttachmentMime(file.type),
      size: file.size,
    });
    const parts = await uploadChunks(file, begin, cipher);
    await completeDirectAttachment({
      data: {
        messageId,
        recipientId,
        attachmentId: begin.attachmentId,
        uploadId: begin.uploadId,
        sizeBytes: file.size,
        chunkCount: begin.partCount,
        noncePrefix: cipher.noncePrefix,
        iv: metadata.iv,
        encryptedMetadata: metadata.ciphertext,
        keyForRecipient: cipher.keyForRecipient,
        keyForSender: cipher.keyForSender,
        parts,
      },
    });
    return { error: null };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Impossibile salvare l’allegato. Riprova." };
  }
}

/** Allegato di una cassetta sicura: la chiave deriva dal codice, mai dal server. */
export async function uploadSecureAttachment(params: {
  file: File;
  threadId: string;
  otp: string;
  salt: string;
}): Promise<{ error: string | null }> {
  const { file, threadId, otp, salt } = params;
  const blocked = await checkFile(file);
  if (blocked) return { error: blocked };
  try {
    const begin = await beginSecureAttachment({ data: { threadId, sizeBytes: file.size } });
    const cipher = await createSecureAttachmentCipher(otp, salt);
    const metadata = await encryptAttachmentMetadata(cipher.key, begin.attachmentId, {
      name: file.name,
      mime: safeAttachmentMime(file.type),
      size: file.size,
    });
    const parts = await uploadChunks(file, begin, cipher);
    await completeSecureAttachment({
      data: {
        threadId,
        attachmentId: begin.attachmentId,
        uploadId: begin.uploadId,
        sizeBytes: file.size,
        chunkCount: begin.partCount,
        noncePrefix: cipher.noncePrefix,
        iv: metadata.iv,
        encryptedMetadata: metadata.ciphertext,
        parts,
      },
    });
    return { error: null };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Impossibile salvare l’allegato. Riprova." };
  }
}

async function internalKey(row: AttachmentRow, userId: string, privateKey: CryptoKey): Promise<CryptoKey> {
  const wrapped = row.owner_id === userId ? row.key_for_sender : row.key_for_recipient;
  if (!wrapped) throw new Error("Non hai una copia della chiave per questo allegato");
  return withSharedKeys(privateKey, () => openInternalAttachmentKey(wrapped, privateKey));
}

async function fetchInternalPart(row: AttachmentRow, part: number): Promise<ArrayBuffer> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Accesso richiesto");
  const response = await fetch(`/api/attachment?id=${encodeURIComponent(row.id)}&part=${part}`, {
    headers: { Authorization: `Bearer ${session.access_token}` },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Allegato non disponibile");
  return response.arrayBuffer();
}

async function readChunkedInternal(row: AttachmentRow, userId: string, privateKey: CryptoKey): Promise<Blob> {
  if (!row.nonce_prefix || !row.chunk_count || !row.cipher_id) throw new Error("Formato allegato non valido");
  const key = await internalKey(row, userId, privateKey);
  const parts: Uint8Array<ArrayBuffer>[] = [];
  for (let index = 0; index < row.chunk_count; index += 1) {
    const encrypted = await fetchInternalPart(row, index);
    parts.push(new Uint8Array(await decryptAttachmentChunk(
      key,
      row.cipher_id,
      row.nonce_prefix,
      index,
      encrypted,
      index === row.chunk_count - 1,
    )));
  }
  return new Blob(parts, { type: "application/octet-stream" });
}

/** Shared reader for preview, save, forward and embedded images. */
async function fetchAttachmentBlob(row: AttachmentRow, userId: string, privateKey: CryptoKey): Promise<Blob> {
  if (row.encryption_version === 2) return readChunkedInternal(row, userId, privateKey);
  if (attachmentObjectKey(row.storage_path)) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("Accesso richiesto");
    const response = await fetch(`/api/attachment?id=${encodeURIComponent(row.id)}`, { headers: { Authorization: `Bearer ${session.access_token}` } });
    if (!response.ok) throw new Error("Allegato non disponibile");
    return response.blob();
  }
  const { data, error } = await supabase.storage.from("attachments").download(row.storage_path);
  if (error || !data) throw new Error("Allegato non disponibile");
  return data;
}

export async function decryptAttachmentMetadata(
  row: AttachmentRow,
  userId: string,
  privateKey: CryptoKey,
): Promise<{ name: string; mime: string; size: number }> {
  if (row.encryption_version !== 2 || !row.encrypted_metadata) {
    return { name: row.filename, mime: row.mime_type, size: row.plain_size_bytes ?? row.size_bytes };
  }
  const key = await internalKey(row, userId, privateKey);
  return decryptChunkMetadata(key, row.cipher_id ?? row.id, { iv: row.iv, ciphertext: row.encrypted_metadata });
}

async function plainAttachment(row: AttachmentRow, userId: string, privateKey: CryptoKey): Promise<{ bytes: ArrayBuffer; name: string; mime: string }> {
  const metadata = await decryptAttachmentMetadata(row, userId, privateKey);
  if (row.encryption_version === 2) {
    const blob = await fetchAttachmentBlob(row, userId, privateKey);
    return { bytes: await blob.arrayBuffer(), name: metadata.name, mime: safeAttachmentMime(metadata.mime) };
  }
  const data = await fetchAttachmentBlob(row, userId, privateKey);
  const wrapped = row.owner_id === userId ? row.key_for_sender : row.key_for_recipient;
  if (!wrapped) throw new Error("Non hai una copia della chiave per questo allegato");
  const bytes = await data.arrayBuffer();
  const plain = await withSharedKeys(privateKey, () => decryptBytes(bytes, row.iv, wrapped, privateKey));
  return { bytes: plain, name: metadata.name, mime: safeAttachmentMime(metadata.mime) };
}

/** Decifra un allegato e restituisce un object URL utilizzabile per l'anteprima. */
export async function decryptAttachmentUrl(row: AttachmentRow, userId: string, privateKey: CryptoKey): Promise<string> {
  const { bytes, mime } = await plainAttachment(row, userId, privateKey);
  return URL.createObjectURL(new Blob([bytes], { type: mime }));
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Scarica un allegato, lo decifra localmente e avvia il salvataggio del file. */
export async function downloadAttachment(row: AttachmentRow, userId: string, privateKey: CryptoKey): Promise<void> {
  const { bytes, name, mime } = await plainAttachment(row, userId, privateKey);
  saveBlob(new Blob([bytes], { type: mime }), name);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Scarica e decifra un allegato restituendolo come File (usato per l'inoltro). */
export async function decryptAttachmentFile(row: AttachmentRow, userId: string, privateKey: CryptoKey): Promise<File> {
  const { bytes, name, mime } = await plainAttachment(row, userId, privateKey);
  return new File([bytes], name, { type: mime });
}

/** Decifra un allegato immagine in un data URL (per immagini cid: incorporate). */
export async function decryptAttachmentDataUrl(row: AttachmentRow, userId: string, privateKey: CryptoKey): Promise<string> {
  const file = await decryptAttachmentFile(row, userId, privateKey);
  const bytes = new Uint8Array(await file.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${file.type};base64,${btoa(bin)}`;
}

export async function decryptSecureAttachmentMetadata(row: SecureAttachmentRow, key: CryptoKey) {
  return decryptChunkMetadata(key, row.id, { iv: row.iv, ciphertext: row.encrypted_metadata });
}

async function fetchSecurePart(row: SecureAttachmentRow, tokenHash: string, otpHash: string, part: number): Promise<ArrayBuffer> {
  const response = await fetch(`/api/secure-attachment?id=${encodeURIComponent(row.id)}&part=${part}`, {
    headers: { "x-secure-token-hash": tokenHash, "x-secure-otp-hash": otpHash },
    credentials: "omit",
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Allegato non disponibile");
  return response.arrayBuffer();
}

/** Download pubblico autorizzato dal codice: nessun URL del bucket viene reso permanente. */
export async function downloadSecureAttachment(
  row: SecureAttachmentRow,
  tokenHash: string,
  otpHash: string,
  key: CryptoKey,
): Promise<void> {
  if (!row.filename) throw new Error("Metadati allegato non disponibili");
  const parts: Uint8Array<ArrayBuffer>[] = [];
  for (let index = 0; index < row.chunk_count; index += 1) {
    const encrypted = await fetchSecurePart(row, tokenHash, otpHash, index);
    parts.push(new Uint8Array(await decryptAttachmentChunk(key, row.id, row.nonce_prefix, index, encrypted, index === row.chunk_count - 1)));
  }
  saveBlob(new Blob(parts, { type: safeAttachmentMime(row.mime_type) }), row.filename);
}
