import { ATTACHMENT_CHUNK_BYTES } from './plan-limits';
export const MAX_IMPORT_MESSAGE_BYTES = 100 * 1024 * 1024;
export type ImportMode = 'all' | '12' | '24';
export function importToCloud(date: string | null, mode: ImportMode, now = new Date()): boolean {
  if (mode === 'all') return true;
  if (!date || !Number.isFinite(Date.parse(date))) return false;
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - Number(mode));
  return Date.parse(date) >= cutoff.getTime();
}
export function importChunkSize(size: number, index: number): number {
  if (!Number.isSafeInteger(size) || size < 1 || size > MAX_IMPORT_MESSAGE_BYTES || !Number.isInteger(index) || index < 0 || index >= Math.ceil(size / ATTACHMENT_CHUNK_BYTES)) throw new Error('Dimensione importazione non valida');
  return Math.min(ATTACHMENT_CHUNK_BYTES, size - index * ATTACHMENT_CHUNK_BYTES);
}
export type ImportMetadata = { subject: string; from: string; date: string | null; folder: string; mbox: boolean };
/** Only the bounded MIME header is needed to decide hybrid import, never all attachments. */
export function importHeader(bytes: Uint8Array, folder: string, mbox: boolean): ImportMetadata {
  const header = new TextDecoder().decode(bytes).split(/\r?\n\r?\n/, 1)[0] ?? '';
  const unfolded = header.replace(/\r?\n[ \t]+/g, ' ');
  const field = (name: string) => (unfolded.match(new RegExp(`^${name}:\\s*(.*)$`, 'im'))?.[1] ?? '').slice(0, 2000);
  const date = field('Date');
  return { subject: field('Subject') || '(Senza oggetto)', from: field('From'), date: Number.isFinite(Date.parse(date)) ? new Date(date).toISOString() : null, folder: folder.slice(0, 2000), mbox };
}
