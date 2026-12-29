// Consenso al controllo AI dello spam: senza, nessun testo esce da MailCripty.
import { supabaseAdmin } from '@/integrations/supabase/client.server'
import { groupMembers, sharedAliasGroup } from '@/lib/shared-aliases.server'

/**
 * Vero solo se il titolare della casella e, per un alias condiviso, ogni altro
 * partecipante hanno accettato. Qualsiasi errore vale come rifiuto.
 */
export async function spamAiAllowed(userId: string, address: string | null): Promise<boolean> {
  try {
    const group = address ? await sharedAliasGroup(supabaseAdmin, address) : null
    const readers = [...new Set([userId, ...(group ? groupMembers(group) : [])])]
    const { data, error } = await supabaseAdmin
      .from('user_settings')
      .select('user_id')
      .in('user_id', readers)
      .eq('spam_filter_enabled', true)
      .not('spam_ai_consent_at', 'is', null)
    if (error) return false
    const accepted = new Set((data ?? []).map((row) => row.user_id))
    return readers.every((id) => accepted.has(id))
  } catch {
    console.error('spam AI consent lookup failed')
    return false
  }
}
