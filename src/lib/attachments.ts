import { supabase } from "@/integrations/supabase/client";
import { decryptBytes, encryptBytes } from "@/lib/crypto";
import { uploadS3Attachment } from "@/lib/attachments.functions";
import { withSharedKeys } from "@/lib/shared-alias-keys";
import { attachmentObjectKey } from "@/lib/attachment-storage";
import { BLOCKED_ATTACHMENT_MESSAGE, isBlockedAttachment, looksExecutable, safeAttachmentMime } from "@/lib/attachment-policy";

export const MAX_ATTACHMENTS_BYTES = 30 * 1024 * 1024;
export const MAX_ATTACHMENT_COUNT = 10;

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
};

/** Cifra un file nel browser e lo carica nello spazio privato dell'utente. */
export async function uploadEncryptedAttachment(params: {
  file: File;
  userId: string;
  messageId: string;
  recipientId: string | null;
  recipientPublicKeyJwk: string | null;
  senderPublicKeyJwk: string | null;
}): Promise<{ error: string | null }> {
  const { file, userId, messageId, recipientId, recipientPublicKeyJwk, senderPublicKeyJwk } = params;
  const jwks: string[] = [];
  if (recipientPublicKeyJwk) jwks.push(recipientPublicKeyJwk);
  if (senderPublicKeyJwk) jwks.push(senderPublicKeyJwk);
  if (jwks.length === 0) return { error: "Nessuna chiave pubblica disponibile per cifrare il file" };

  if (isBlockedAttachment(file.name, file.type)) return { error: BLOCKED_ATTACHMENT_MESSAGE };
  const raw = await file.arrayBuffer();
  if (looksExecutable(raw)) return { error: BLOCKED_ATTACHMENT_MESSAGE };
  const { bytes, iv, wrappedKeys } = await encryptBytes(raw, jwks);
  const keyForRecipient = recipientPublicKeyJwk ? (wrappedKeys[0] ?? null) : null;
  const keyForSender = senderPublicKeyJwk
    ? (recipientPublicKeyJwk ? (wrappedKeys[1] ?? null) : (wrappedKeys[0] ?? null))
    : null;

  const form = new FormData();
  form.set("file", new Blob([bytes]));
  form.set("metadata", JSON.stringify({ messageId, recipientId, filename: file.name, mime: file.type || "application/octet-stream", iv, keyForRecipient, keyForSender }));
  try { return await uploadS3Attachment({ data: form }); }
  catch { return { error: "Impossibile salvare l’allegato. Riprova." }; }

}

/** Shared reader for preview, save, forward and embedded images. */
async function fetchAttachmentBlob(row: AttachmentRow): Promise<Blob> {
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

/** Decifra un allegato e restituisce un object URL utilizzabile per l'anteprima. */
export async function decryptAttachmentUrl(
  row: AttachmentRow,
  userId: string,
  privateKey: CryptoKey,
): Promise<string> {
  const data = await fetchAttachmentBlob(row);
  const wrapped = row.owner_id === userId ? row.key_for_sender : row.key_for_recipient;
  if (!wrapped) throw new Error("Non hai una copia della chiave per questo allegato");
  const bytes = await data.arrayBuffer();
  const plain = await withSharedKeys(privateKey, () => decryptBytes(bytes, row.iv, wrapped, privateKey));
  return URL.createObjectURL(new Blob([plain], { type: safeAttachmentMime(row.mime_type) }));
}

/** Scarica un allegato, lo decifra localmente e avvia il salvataggio del file. */
export async function downloadAttachment(
  row: AttachmentRow,
  userId: string,
  privateKey: CryptoKey,
): Promise<void> {
  const data = await fetchAttachmentBlob(row);

  const wrapped = row.owner_id === userId ? row.key_for_sender : row.key_for_recipient;
  if (!wrapped) throw new Error("Non hai una copia della chiave per questo allegato");

  const bytes = await data.arrayBuffer();
  const plain = await withSharedKeys(privateKey, () => decryptBytes(bytes, row.iv, wrapped, privateKey));
  const url = URL.createObjectURL(new Blob([plain], { type: safeAttachmentMime(row.mime_type) }));
  const a = document.createElement("a");
  a.href = url;
  a.download = row.filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Scarica e decifra un allegato restituendolo come File (usato per l'inoltro). */
export async function decryptAttachmentFile(
  row: AttachmentRow,
  userId: string,
  privateKey: CryptoKey,
): Promise<File> {
  const data = await fetchAttachmentBlob(row);
  const wrapped = row.owner_id === userId ? row.key_for_sender : row.key_for_recipient;
  if (!wrapped) throw new Error("Non hai una copia della chiave per questo allegato");
  const bytes = await data.arrayBuffer();
  const plain = await withSharedKeys(privateKey, () => decryptBytes(bytes, row.iv, wrapped, privateKey));
  return new File([plain], row.filename, { type: safeAttachmentMime(row.mime_type) });
}

/** Decifra un allegato immagine in un data URL (per immagini cid: incorporate). */
export async function decryptAttachmentDataUrl(row: AttachmentRow, userId: string, privateKey: CryptoKey): Promise<string> {
  const file = await decryptAttachmentFile(row, userId, privateKey);
  const bytes = new Uint8Array(await file.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${row.mime_type};base64,${btoa(bin)}`;
}
