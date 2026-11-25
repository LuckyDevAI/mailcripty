import { supabase } from "@/integrations/supabase/client";
import { decryptBytes, encryptBytes } from "@/lib/crypto";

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

  const raw = await file.arrayBuffer();
  const { bytes, iv, wrappedKeys } = await encryptBytes(raw, jwks);
  const path = `${userId}/${crypto.randomUUID()}`;

  const { error: uploadError } = await supabase.storage
    .from("attachments")
    .upload(path, new Blob([bytes]), { contentType: "application/octet-stream" });
  if (uploadError) return { error: uploadError.message };

  const keyForRecipient = recipientPublicKeyJwk ? (wrappedKeys[0] ?? null) : null;
  const keyForSender = senderPublicKeyJwk
    ? (recipientPublicKeyJwk ? (wrappedKeys[1] ?? null) : (wrappedKeys[0] ?? null))
    : null;

  const { error } = await supabase.from("attachments").insert({
    message_id: messageId,
    owner_id: userId,
    recipient_id: recipientId,
    storage_path: path,
    filename: file.name,
    mime_type: file.type || "application/octet-stream",
    size_bytes: bytes.byteLength,
    iv,
    key_for_recipient: keyForRecipient,
    key_for_sender: keyForSender,
  });
  return { error: error?.message ?? null };
}

/** Decifra un allegato e restituisce un object URL utilizzabile per l'anteprima. */
export async function decryptAttachmentUrl(
  row: AttachmentRow,
  userId: string,
  privateKey: CryptoKey,
): Promise<string> {
  const { data, error } = await supabase.storage.from("attachments").download(row.storage_path);
  if (error || !data) throw new Error(error?.message ?? "File non disponibile");
  const wrapped = row.owner_id === userId ? row.key_for_sender : row.key_for_recipient;
  if (!wrapped) throw new Error("Non hai una copia della chiave per questo allegato");
  const plain = await decryptBytes(await data.arrayBuffer(), row.iv, wrapped, privateKey);
  return URL.createObjectURL(new Blob([plain], { type: row.mime_type }));
}

/** Scarica un allegato, lo decifra localmente e avvia il salvataggio del file. */
export async function downloadAttachment(
  row: AttachmentRow,
  userId: string,
  privateKey: CryptoKey,
): Promise<void> {
  const { data, error } = await supabase.storage.from("attachments").download(row.storage_path);
  if (error || !data) throw new Error(error?.message ?? "File non disponibile");

  const wrapped = row.owner_id === userId ? row.key_for_sender : row.key_for_recipient;
  if (!wrapped) throw new Error("Non hai una copia della chiave per questo allegato");

  const plain = await decryptBytes(await data.arrayBuffer(), row.iv, wrapped, privateKey);
  const url = URL.createObjectURL(new Blob([plain], { type: row.mime_type }));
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
  const { data, error } = await supabase.storage.from("attachments").download(row.storage_path);
  if (error || !data) throw new Error(error?.message ?? "File non disponibile");
  const wrapped = row.owner_id === userId ? row.key_for_sender : row.key_for_recipient;
  if (!wrapped) throw new Error("Non hai una copia della chiave per questo allegato");
  const plain = await decryptBytes(await data.arrayBuffer(), row.iv, wrapped, privateKey);
  return new File([plain], row.filename, { type: row.mime_type || "application/octet-stream" });
}

/** Decifra un allegato immagine in un data URL (per immagini cid: incorporate). */
export async function decryptAttachmentDataUrl(row: AttachmentRow, userId: string, privateKey: CryptoKey): Promise<string> {
  const file = await decryptAttachmentFile(row, userId, privateKey);
  const bytes = new Uint8Array(await file.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${row.mime_type};base64,${btoa(bin)}`;
}
