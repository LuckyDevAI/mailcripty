// Server-only helpers for per-app-user connector credentials.
import { decryptConnectionKey, encryptConnectionKey } from '@/server/connectionKeyCrypto'

export async function saveConnectionKeyForUser(
  userId: string,
  connectorId: string,
  connectionAPIKey: string,
  accountLabel?: string | null,
) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const { error } = await (supabaseAdmin as any).from('app_user_connections').upsert(
    {
      user_id: userId,
      connector_id: connectorId,
      connection_key_ciphertext: encryptConnectionKey(connectionAPIKey),
      account_label: accountLabel ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,connector_id' },
  )
  if (error) throw new Error(error.message)
}

export async function setConnectionLabel(
  userId: string,
  connectorId: string,
  accountLabel: string | null,
) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  await (supabaseAdmin as any)
    .from('app_user_connections')
    .update({ account_label: accountLabel })
    .eq('user_id', userId)
    .eq('connector_id', connectorId)
}

export async function getConnectionForUser(userId: string, connectorId: string) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const { data, error } = await (supabaseAdmin as any)
    .from('app_user_connections')
    .select('connection_key_ciphertext, account_label')
    .eq('user_id', userId)
    .eq('connector_id', connectorId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  return {
    connectionAPIKey: decryptConnectionKey(data.connection_key_ciphertext as string),
    accountLabel: (data.account_label as string | null) ?? null,
  }
}

export async function getConnectionKeyForUser(userId: string, connectorId: string) {
  const row = await getConnectionForUser(userId, connectorId)
  return row?.connectionAPIKey ?? null
}

export async function deleteConnectionForUser(userId: string, connectorId: string) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  await (supabaseAdmin as any)
    .from('app_user_connections')
    .delete()
    .eq('user_id', userId)
    .eq('connector_id', connectorId)
}
