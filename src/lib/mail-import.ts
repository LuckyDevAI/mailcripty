import { base64ToBytes, bytesToBase64, attachmentNonce, createInternalAttachmentCipher, decryptAttachmentChunk, encryptAttachmentChunk, encryptedChunkRange } from './attachment-chunks';
import { unwrapAttachmentKey } from './crypto';
import { importHeader, importToCloud, importChunkSize, type ImportMode, type ImportMetadata } from './mail-import-policy';
import { ATTACHMENT_CHUNK_BYTES } from './plan-limits';
import type { ImportRow } from './mail-import.functions';
export type LocalMail = { hash: string; length: number; folder: string; name: string; mbox: boolean };
export type DesktopMailImport = {
  choose: (ownerId: string) => Promise<{ name: string; checkpoint: { completed: number; folders: Record<string, number> }; checkpointAvailable: boolean } | null>;
  next: () => Promise<LocalMail | null>;
  browseNext: () => Promise<LocalMail | null>;
  browseRead: (hash: string, offset: number, length: number) => Promise<string>;
  read: (hash: string, offset: number, length: number) => Promise<string>;
  ack: (hash: string) => Promise<{ completed: number; folders: Record<string, number> }>;
  close: () => Promise<null>;
};
export function desktopMailImport(): DesktopMailImport | null {
  if (typeof window === 'undefined') return null;
  return (window as Window & { mailcriptyDesktop?: { mailImport?: DesktopMailImport } }).mailcriptyDesktop?.mailImport ?? null;
}
const aad = (hash: string) => new TextEncoder().encode(`mailcripty/import/metadata/${hash}`);
async function restoreKey(wrapped: string, privateKey: CryptoKey): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', await unwrapAttachmentKey(wrapped, privateKey), 'AES-GCM', false, ['encrypt','decrypt']);
}
export async function readImportMetadata(row: ImportRow, privateKey: CryptoKey): Promise<ImportMetadata> {
  const key = await restoreKey(row.wrapped_key, privateKey);
  const bytes = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: attachmentNonce(base64ToBytes(row.nonce_prefix), 0xffffffff), additionalData: aad(row.source_hash) }, key, base64ToBytes(row.encrypted_metadata));
  const parsed = JSON.parse(new TextDecoder().decode(bytes));
  if (typeof parsed.subject !== 'string' || typeof parsed.from !== 'string' || typeof parsed.folder !== 'string' || typeof parsed.mbox !== 'boolean' || (parsed.date !== null && typeof parsed.date !== 'string')) throw new Error('Metadati non leggibili');
  return parsed as ImportMetadata;
}
export type ImportRpc = {
  begin: (input: { hash: string; size: number; wrappedKey: string; nonce: string; metadata: string }) => Promise<{ row: ImportRow; duplicate: boolean; uploads: { url: string; partNumber: number }[] }>;
  complete: (input: { id: string; parts: { partNumber: number; etag: string }[] }) => Promise<unknown>;
};
export async function importLocalMail(bridge: DesktopMailImport, local: LocalMail, mode: ImportMode, publicKey: string, privateKey: CryptoKey, rpc: ImportRpc, signal: AbortSignal): Promise<'cloud'|'local'|'duplicate'> {
  const header = base64ToBytes(await bridge.read(local.hash, 0, Math.min(local.length, 65536)));
  const metadata = importHeader(header, local.folder, local.mbox);
  try {
    // Decode RFC 2047 subjects/names from the bounded header, never parse the whole archive here.
    const { default: PostalMime } = await import('postal-mime');
    const decoded = await PostalMime.parse(header);
    if (decoded.subject) metadata.subject = decoded.subject.slice(0, 2000);
    if (decoded.from?.address) metadata.from = (decoded.from.name ? `${decoded.from.name} <${decoded.from.address}>` : decoded.from.address).slice(0, 2000);
  } catch { /* Keep the original header fields if this exported MIME header is malformed. */ }

  if (!importToCloud(metadata.date, mode)) return 'local';
  signal.throwIfAborted();
  const cipher = await createInternalAttachmentCipher(publicKey, null);
  if (!cipher.keyForRecipient) throw new Error('Chiave non disponibile');
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: attachmentNonce(base64ToBytes(cipher.noncePrefix), 0xffffffff), additionalData: aad(local.hash) }, cipher.key, new TextEncoder().encode(JSON.stringify(metadata)));
  const begun = await rpc.begin({ hash: local.hash, size: local.length, wrappedKey: cipher.keyForRecipient, nonce: cipher.noncePrefix, metadata: bytesToBase64(encrypted) });
  if (begun.duplicate) return 'duplicate';
  // Resume with the originally persisted key/nonce, never change keys for an existing upload.
  const key = await restoreKey(begun.row.wrapped_key, privateKey);
  const parts: { partNumber: number; etag: string }[] = [];
  for (const part of begun.uploads) {
    signal.throwIfAborted();
    const index = part.partNumber - 1;
    const raw = base64ToBytes(await bridge.read(local.hash, index * ATTACHMENT_CHUNK_BYTES, importChunkSize(local.length, index)));
    const block = await encryptAttachmentChunk(key, begun.row.id, begun.row.nonce_prefix, index, raw.buffer, index === begun.row.chunk_count - 1);
    const response = await fetch(part.url, { method: 'PUT', body: block, signal, redirect: 'error' });
    if (!response.ok) throw new Error('Caricamento interrotto: riprendi per ritentare');
    const etag = response.headers.get('etag');
    if (!etag) throw new Error('Hetzner non espone ETag: verifica la configurazione CORS');
    parts.push({ partNumber: part.partNumber, etag });
  }
  signal.throwIfAborted();
  await rpc.complete({ id: begun.row.id, parts });
  return 'cloud';
}
export async function readCloudImport(row: ImportRow, privateKey: CryptoKey, url: string, signal: AbortSignal): Promise<Uint8Array<ArrayBuffer>> {
  const key = await restoreKey(row.wrapped_key, privateKey);
  const output = new Uint8Array(row.size_bytes);
  for (let index=0; index<row.chunk_count; index++) {
    const range = encryptedChunkRange(row.size_bytes+row.chunk_count*16,row.chunk_count,index);
    const response = await fetch(url, { headers: { Range: `bytes=${range.start}-${range.end}` }, signal, redirect: 'error' });
    if (response.status !== 206 || response.headers.get('content-range') !== `bytes ${range.start}-${range.end}/${row.size_bytes+row.chunk_count*16}`) { await response.body?.cancel(); throw new Error('Download a blocchi non disponibile'); }
    const encrypted = await response.arrayBuffer();
    if (encrypted.byteLength !== range.end-range.start+1) throw new Error('Blocco incompleto');
    const plain = await decryptAttachmentChunk(key,row.id,row.nonce_prefix,index,encrypted,index===row.chunk_count-1);
    output.set(new Uint8Array(plain),index*ATTACHMENT_CHUNK_BYTES);
  }
  return output;
}
export async function readLocalImport(bridge: DesktopMailImport, local: LocalMail, signal: AbortSignal): Promise<Uint8Array<ArrayBuffer>> {
  const output=new Uint8Array(local.length);
  for(let offset=0;offset<local.length;offset+=ATTACHMENT_CHUNK_BYTES) {
    signal.throwIfAborted();
    output.set(base64ToBytes(await bridge.browseRead(local.hash,offset,Math.min(ATTACHMENT_CHUNK_BYTES,local.length-offset))),offset);
  }
  return output;
}
/** Preserve original raw MIME in cloud; only undo mboxrd escaping when displaying its contents. */
export function unescapeMbox(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  // MIME may contain 8-bit parts: Latin-1 roundtrip keeps their bytes intact.
  let text='';
  for(let offset=0;offset<bytes.length;offset+=32768) text+=String.fromCharCode(...bytes.subarray(offset,offset+32768));
  return Uint8Array.from(text.replace(/^>(>*From )/gm,'$1'),c=>c.charCodeAt(0));
}
