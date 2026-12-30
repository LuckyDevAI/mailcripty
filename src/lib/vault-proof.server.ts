import { supabaseAdmin } from '@/integrations/supabase/client.server'
import { parsePublicJwk } from '@/lib/crypto'
import { isPublicSiteHost } from '@/lib/security-headers'

const CHALLENGE_MS = 2 * 60_000
/** Il blocco automatico scelto dall'utente arriva al massimo a 4 ore. */
const UNLOCK_MS = 4 * 3600_000 + 5 * 60_000
const UUID = /^[0-9a-f-]{36}$/i

const b64 = (bytes: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(bytes)))

async function sha256(value: string) {
  return b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))
}

function sessionOf(value: unknown): string {
  if (typeof value !== 'string' || !UUID.test(value)) throw new Error('Sessione non valida')
  return value
}

export async function issueVaultChallenge(userId: string, session: unknown): Promise<string | null> {
  const sessionId = sessionOf(session)
  const { data: profile, error } = await supabaseAdmin
    .from('profiles').select('public_key_jwk').eq('id', userId).maybeSingle()
  if (error) throw new Error('Verifica dello sblocco non disponibile')
  if (!profile?.public_key_jwk) return null

  const answer = b64(crypto.getRandomValues(new Uint8Array(32)))
  const key = await crypto.subtle.importKey(
    'jwk', parsePublicJwk(profile.public_key_jwk), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt'],
  )
  const challenge = b64(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, key, new TextEncoder().encode(answer)))

  await supabaseAdmin.from('vault_unlock_sessions').delete()
    .eq('user_id', userId).neq('session_id', sessionId)
    .lt('created_at', new Date(Date.now() - 30 * 86400_000).toISOString())
  const { error: saveError } = await supabaseAdmin.from('vault_unlock_sessions').upsert({
    session_id: sessionId,
    user_id: userId,
    challenge_hash: await sha256(answer),
    challenge_expires_at: new Date(Date.now() + CHALLENGE_MS).toISOString(),
  })
  if (saveError) throw new Error('Verifica dello sblocco non disponibile')
  return challenge
}

export async function acceptVaultAnswer(userId: string, session: unknown, answer: string, host: string | null) {
  const now = Date.now()
  // Confronto, scadenza e consumo in un solo passaggio: una risposta vale una volta.
  const { data, error } = await supabaseAdmin.from('vault_unlock_sessions')
    .update({
      unlocked_until: new Date(now + UNLOCK_MS).toISOString(),
      challenge_hash: null,
      challenge_expires_at: null,
    })
    .eq('session_id', sessionOf(session)).eq('user_id', userId)
    .eq('challenge_hash', await sha256(answer))
    .gt('challenge_expires_at', new Date(now).toISOString())
    .select('session_id')
  if (error) throw new Error('Verifica dello sblocco non disponibile')
  if (!data?.length) return false

  // Il primo sblocco riuscito dal sito pubblicato attiva la protezione per tutti:
  // prima di allora la versione online non sapeva fornire la prova.
  if (isPublicSiteHost(host)) {
    const { error: enforceError } = await supabaseAdmin.from('vault_enforcement')
      .upsert({ scope: 'all' }, { onConflict: 'scope', ignoreDuplicates: true })
    if (enforceError) console.error('protezione dello sblocco non attivata', enforceError.message)
  }
  return true
}

export async function closeVaultSession(userId: string, session: unknown) {
  const { error } = await supabaseAdmin.from('vault_unlock_sessions').delete()
    .eq('session_id', sessionOf(session)).eq('user_id', userId)
  if (error) throw new Error('Blocco non registrato')
}
