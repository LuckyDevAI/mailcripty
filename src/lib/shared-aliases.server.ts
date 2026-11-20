import { canonicalMailAddress } from '@/lib/site-edition'

export type SharedAliasGroup = { aliasId: string; address: string; ownerId: string; managerIds: string[] }

/** Gruppo di condivisione di un alias (titolare + manager assegnati), o null se non condiviso. */
export async function sharedAliasGroup(admin: any, address: string): Promise<SharedAliasGroup | null> {
  const canon = canonicalMailAddress(address.trim().toLowerCase())
  const { data: assignments } = await admin
    .from('shared_alias_assignments')
    .select('manager_id, user_aliases!inner(id, address, user_id, is_active)')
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
