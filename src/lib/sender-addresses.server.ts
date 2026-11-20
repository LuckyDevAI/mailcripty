import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/integrations/supabase/types'
import { canonicalMailAddress, isMailCriptyAddress } from '@/lib/site-edition'

/** Authorization uses owner-scoped reads, never a browser-provided sender list. */
export async function resolveOwnedSender(
  supabase: SupabaseClient<Database>, userId: string, requested?: string,
): Promise<string> {
  const { data: profile, error } = await supabase.from('profiles')
    .select('email, mailcripty_address').eq('id', userId).maybeSingle()
  if (error) throw new Error(error.message)
  const primary = (profile?.mailcripty_address ?? profile?.email ?? '').toLowerCase()
  const address = requested?.trim().toLowerCase() || primary
  if (!address) throw new Error('Profilo non trovato')
  if (canonicalMailAddress(address) === canonicalMailAddress(primary)) return address

  const { data: aliases, error: aliasError } = await supabase.from('user_aliases')
    .select('address').eq('user_id', userId).eq('is_active', true)
  if (aliasError) throw new Error(aliasError.message)
  if (aliases?.some((a) => canonicalMailAddress(a.address) === canonicalMailAddress(address))) return address
  {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { aliasesSharedWith } = await import('@/lib/shared-aliases.server')
    const shared = await aliasesSharedWith(supabaseAdmin, userId)
    if (shared.some((a) => canonicalMailAddress(a) === canonicalMailAddress(address))) return address
  }
  if (isMailCriptyAddress(address)) throw new Error('Mittente non autorizzato per questo account.')

  const { data: member, error: memberError } = await supabase.from('org_members')
    .select('org_id').eq('user_id', userId).eq('address', address).eq('status', 'active').maybeSingle()
  if (memberError) throw new Error(memberError.message)
  if (member) {
    const { data: domain, error: domainError } = await supabase.from('org_domains')
      .select('id').eq('org_id', member.org_id).eq('domain', address.split('@')[1] ?? '')
      .eq('status', 'active').maybeSingle()
    if (domainError) throw new Error(domainError.message)
    if (domain) return address
  }
  throw new Error('Mittente non autorizzato per questo account.')
}