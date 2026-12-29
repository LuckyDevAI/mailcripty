import { parsePublicJwk } from '@/lib/crypto'
import { canonicalMailAddress } from '@/lib/site-edition'

export type SharedAliasGroup = { aliasId: string; address: string; ownerId: string; managerIds: string[] }

/** Gruppo di condivisione di un alias (titolare + manager assegnati), o null se non condiviso. */
export async function sharedAliasGroup(admin: any, address: string): Promise<SharedAliasGroup | null> {
  const canon = canonicalMailAddress(address.trim().toLowerCase())
  const { data: assignments, error } = await admin
    .from('shared_alias_assignments')
    .select('manager_id, user_aliases!inner(id, address, user_id, is_active)')
  if (error) throw new Error('Condivisioni alias non disponibili')
  const rows = ((assignments ?? []) as any[]).filter(
    (r) => r.user_aliases?.is_active && canonicalMailAddress(String(r.user_aliases.address)) === canon,
  )
  if (rows.length === 0) return null
  const a = rows[0].user_aliases
  return {
    aliasId: a.id,
    address: String(a.address).toLowerCase(),
    ownerId: a.user_id,
    managerIds: [...new Set(rows.map((r) => r.manager_id as string))],
  }
}

/** Partecipanti (titolare + manager) di un alias condiviso. */
export function groupMembers(g: SharedAliasGroup): string[] {
  return [...new Set([g.ownerId, ...g.managerIds])]
}

/** Impronta RFC 7638 della chiave, uguale a `keyId` calcolato nel browser. */
export async function publicKeyId(publicKeyJwk: string): Promise<string> {
  const { e, n } = parsePublicJwk(publicKeyJwk)
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify({ e, kty: 'RSA', n })))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Chiavi pubbliche dei partecipanti: solo per uso interno e per il titolare, mai per chi scrive. */
export async function groupMemberKeys(admin: any, group: SharedAliasGroup) {
  const { data, error } = await admin.from('profiles').select('id, public_key_jwk').in('id', groupMembers(group))
  if (error) throw new Error('Chiavi dell’alias non disponibili')
  return (data ?? []) as { id: string; public_key_jwk: string | null }[]
}

/**
 * Chiave attuale di un alias condiviso, valida solo se le copie corrispondono esattamente ai
 * partecipanti di oggi e alle loro chiavi personali; altrimenti null (il titolare la rigenera).
 */
export async function currentAliasKey(admin: any, group: SharedAliasGroup): Promise<{ publicKeyJwk: string; keyId: string } | null> {
  const { data: key, error } = await admin.from('shared_alias_keys').select('id, key_id, public_key_jwk')
    .eq('alias_id', group.aliasId).order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (error) throw new Error('Chiave dell’alias non disponibile')
  if (!key) return null
  const { data: wraps, error: wrapError } = await admin.from('shared_alias_key_wraps').select('user_id, member_key_id').eq('alias_key_id', key.id)
  if (wrapError) throw new Error('Chiave dell’alias non disponibile')
  const byUser = new Map(((wraps ?? []) as { user_id: string; member_key_id: string }[]).map((w) => [w.user_id, w.member_key_id]))
  const members = groupMembers(group)
  const profiles = await groupMemberKeys(admin, group)
  if (byUser.size !== members.length || profiles.length !== members.length) return null
  for (const p of profiles) {
    if (!p.public_key_jwk || byUser.get(p.id) !== (await publicKeyId(p.public_key_jwk))) return null
  }
  return { publicKeyJwk: key.public_key_jwk, keyId: key.key_id }
}

/** Gruppo e chiave per la consegna a un indirizzo esatto; il gruppo resta sul server. */
export async function sharedDelivery(admin: any, address: string) {
  const group = await sharedAliasGroup(admin, address)
  if (!group) return null
  const { data: resolved, error } = await admin.rpc('lookup_recipient', { _address: address })
  if (error || resolved?.[0]?.id !== group.ownerId) throw new Error('Destinatario condiviso non disponibile')
  return { group, key: await currentAliasKey(admin, group) }
}

/** Alias condivisi con un manager. */
export async function aliasesSharedWith(admin: any, userId: string): Promise<string[]> {
  const { data } = await admin
    .from('shared_alias_assignments')
    .select('user_aliases!inner(address, is_active)')
    .eq('manager_id', userId)
  return ((data ?? []) as any[])
    .filter((r) => r.user_aliases?.is_active)
    .map((r) => String(r.user_aliases.address).toLowerCase())
}
