/** Versioned reference: old paths continue to use Lovable Cloud. */
export const S3_ATTACHMENT_PREFIX = 'hetzner:'
export function attachmentObjectKey(path: string): string | null {
  if (!path.startsWith(S3_ATTACHMENT_PREFIX)) return null
  const key = path.slice(S3_ATTACHMENT_PREFIX.length)
  if (!/^(?:exp-(?:7|15|30)d\/)?[0-9a-f-]{36}\/[0-9a-f-]{36}$/i.test(key)) throw new Error('Percorso allegato non valido')
  return key
}
export function canReadAttachment(row: { owner_id: string; recipient_id: string | null }, userId: string) {
  return row.owner_id === userId || row.recipient_id === userId
}
