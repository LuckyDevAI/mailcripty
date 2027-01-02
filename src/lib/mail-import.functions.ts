import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireActiveAccount } from './active-account-middleware';
import { MAX_IMPORT_MESSAGE_BYTES, importChunkSize } from './mail-import-policy';
const id = z.string().uuid();
const begin = z.object({ hash: z.string().regex(/^[0-9a-f]{64}$/), size: z.number().int().min(1).max(MAX_IMPORT_MESSAGE_BYTES), wrappedKey: z.string().min(1).max(4000), nonce: z.string().regex(/^[A-Za-z0-9+/]{11}=$/), metadata: z.string().min(1).max(24000) });
const selected = z.object({ id });
export type ImportRow = { id: string; source_hash: string; size_bytes: number; chunk_count: number; wrapped_key: string; nonce_prefix: string; encrypted_metadata: string; state: 'pending'|'ready'; created_at: string };
export const beginMailImport = createServerFn({ method: 'POST' }).middleware([requireActiveAccount]).inputValidator((v: unknown) => begin.parse(v)).handler(async ({ data, context }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { s3Request, s3PresignedUrl } = await import('./hetzner-s3.server');
  const { data: reserved, error } = await supabaseAdmin.rpc('reserve_mail_import', { _owner: context.userId, _hash: data.hash, _size: data.size, _wrapped: data.wrappedKey, _nonce: data.nonce, _metadata: data.metadata });
  if (error) throw new Error(error.message.includes('Spazio') ? 'Spazio del piano esaurito: conserva lo storico sul SSD o chiedi informazioni.' : 'Importazione non disponibile; verifica piano e account.');
  const row = reserved as unknown as ImportRow & { upload_id: string | null; is_new: boolean };
  if (row.state === 'ready') return { row, duplicate: true, uploads: [] as { url: string; partNumber: number }[] };
  if (row.size_bytes !== data.size) throw new Error('Origine modificata');
  const key = `${context.userId}/${row.id}`;
  if (!row.is_new) {
    // Recover a successful S3 completion whose database acknowledgement was lost.
    try {
      const head = await s3Request('HEAD', key);
      if (Number(head.headers.get('content-length')) === row.size_bytes + row.chunk_count * 16) {
        const { error: updateError } = await supabaseAdmin.from('mail_imports').update({ state: 'ready' }).eq('id', row.id).eq('owner_id', context.userId);
        if (updateError) throw new Error('Importazione non salvata');
        return { row: { ...row, state: 'ready' as const }, duplicate: true, uploads: [] as { url: string; partNumber: number }[] };
      }
    } catch { /* An incomplete multipart upload has no finished object yet. */ }
  }
  let uploadId = row.upload_id;
  if (row.is_new) {
    const response = await s3Request('POST', key, undefined, { query: { uploads: '' } });
    uploadId = (await response.text()).match(/<UploadId>([^<]+)<\/UploadId>/)?.[1] ?? null;
    if (!uploadId) throw new Error('Impossibile avviare il caricamento');
    const { error: updateError } = await supabaseAdmin.from('mail_imports').update({ upload_id: uploadId }).eq('id', row.id).eq('owner_id', context.userId);
    if (updateError) { await s3Request('DELETE', key, undefined, { query: { uploadId } }).catch(() => undefined); throw new Error('Impossibile salvare il caricamento'); }
  }
  if (!uploadId) throw new Error('Importazione incompleta: rimuovila dall’archivio e riprova.');
  return { row, duplicate: false, uploads: Array.from({ length: row.chunk_count }, (_, index) => ({ partNumber: index + 1, url: s3PresignedUrl('PUT', key, { query: { uploadId, partNumber: index + 1 }, expiresSeconds: 900, contentLength: importChunkSize(row.size_bytes, index) + 16 }) })) };
});
export const completeMailImport = createServerFn({ method: 'POST' }).middleware([requireActiveAccount]).inputValidator((v: unknown) => z.object({ id, parts: z.array(z.object({ partNumber: z.number().int().min(1).max(20), etag: z.string().regex(/^"?[a-f0-9-]{1,100}"?$/i) })).min(1).max(20) }).parse(v)).handler(async ({ data, context }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { s3Request } = await import('./hetzner-s3.server');
  const { data: row, error } = await supabaseAdmin.from('mail_imports').select('*').eq('id', data.id).eq('owner_id', context.userId).single();
  if (error || !row) throw new Error('Importazione non autorizzata');
  if (row.state === 'ready') return { ok: true };
  if (!row.upload_id || data.parts.length !== row.chunk_count || data.parts.some((p, i) => p.partNumber !== i + 1)) throw new Error('Caricamento incompleto');
  const key = `${context.userId}/${row.id}`;
  const xml = `<CompleteMultipartUpload>${data.parts.map((p) => `<Part><PartNumber>${p.partNumber}</PartNumber><ETag>${p.etag}</ETag></Part>`).join('')}</CompleteMultipartUpload>`;
  try {
    const result = await s3Request('POST', key, xml, { query: { uploadId: row.upload_id }, contentType: 'application/xml' });
    if ((await result.text()).includes('<Error>')) throw new Error('Caricamento non completato');
  } catch {
    // A prior completion may have succeeded before the connection was lost. HEAD proves it below.
  }
  const head = await s3Request('HEAD', key);
  if (Number(head.headers.get('content-length')) !== row.size_bytes + row.chunk_count * 16) throw new Error('Dimensione importazione non valida');
  const { error: updateError } = await supabaseAdmin.from('mail_imports').update({ state: 'ready' }).eq('id', row.id).eq('owner_id', context.userId);
  if (updateError) throw new Error('Importazione non salvata: riprova');
  return { ok: true };
});
export const listMailImports = createServerFn({ method: 'GET' }).middleware([requireActiveAccount]).inputValidator((v: unknown) => z.object({ before: z.object({ date: z.string().datetime({ offset: true }).transform(value => new Date(value).toISOString()), id }).optional() }).parse(v ?? {})).handler(async ({ data, context }) => {
  let query = context.supabase.from('mail_imports').select('id,source_hash,size_bytes,chunk_count,wrapped_key,nonce_prefix,encrypted_metadata,state,created_at').order('created_at', { ascending: false }).order('id', { ascending: false }).limit(50);
  if (data.before) query = query.or(`created_at.lt.${data.before.date},and(created_at.eq.${data.before.date},id.lt.${data.before.id})`);
  const { data: rows, error } = await query;
  if (error) throw new Error('Archivio non disponibile');
  return rows as ImportRow[];
});
export const readMailImport = createServerFn({ method: 'GET' }).middleware([requireActiveAccount]).inputValidator((v: unknown) => selected.parse(v)).handler(async ({ data, context }) => {
  const { data: row, error } = await context.supabase.from('mail_imports').select('id,size_bytes,chunk_count,state').eq('id', data.id).single();
  if (error || !row || row.state !== 'ready') throw new Error('Messaggio non disponibile');
  const { s3PresignedUrl } = await import('./hetzner-s3.server');
  return { url: s3PresignedUrl('GET', `${context.userId}/${row.id}`, { expiresSeconds: 60 }) };
});
export const deleteMailImport = createServerFn({ method: 'POST' }).middleware([requireActiveAccount]).inputValidator((v: unknown) => selected.parse(v)).handler(async ({ data, context }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { error } = await supabaseAdmin.from('mail_imports').delete().eq('id', data.id).eq('owner_id', context.userId);
  if (error) throw new Error('Importazione non eliminata');
  return { ok: true };
});
