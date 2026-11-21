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

/** Exact-address delivery discovery is available to senders, not only alias members. */
export async function sharedDeliveryTargets(admin: any, address: string) {
  const group = await sharedAliasGroup(admin, address)
  if (!group) return null
  const { data: resolved, error: lookupError } = await admin.rpc('lookup_recipient', { _address: address })
  if (lookupError || resolved?.[0]?.id !== group.ownerId) throw new Error('Destinatario condiviso non disponibile')
  const members = groupMembers(group)
  const { data: profiles, error } = await admin.from('profiles').select('id, public_key_jwk').in('id', members)
  if (error) throw new Error('Chiavi dei destinatari non disponibili')
  const targets = members.map((id) => {
    const profile = (profiles as { id: string; public_key_jwk: string | null }[] | null)?.find((p) => p.id === id)
    if (!profile?.public_key_jwk) throw new Error('Un partecipante dell’alias non ha ancora generato le chiavi')
    return { id, public_key_jwk: profile.public_key_jwk }
  })
  return { group, targets }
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
