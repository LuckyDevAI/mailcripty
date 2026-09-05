import { createServerFn } from '@tanstack/react-start'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'

export type ClientSpamRule = { pattern: string; weight: number; is_regex?: boolean }

/**
 * Regole antispam aggiornabili lette dal database (livello 2 del motore server).
 * Servono al controllo lato client prima dell'invio: stesse regole, nessun round-trip.
 */
export const getClientSpamRules = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async (): Promise<{ rules: ClientSpamRule[]; updatedAt: string }> => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { data } = await supabaseAdmin
      .from('spam_rules')
      .select('pattern, weight, is_regex')
      .eq('enabled', true)
      .order('weight', { ascending: false })
      .limit(200)
    const rules = ((data ?? []) as ClientSpamRule[]).filter(
      (r) => typeof r.pattern === 'string' && r.pattern.length > 1 && r.pattern.length < 200,
    )
    return { rules, updatedAt: new Date().toISOString() }
  })

export type AdminSpamRule = {
  id: string
  pattern: string
  is_regex: boolean
  weight: number
  origin: string
  hits: number
  enabled: boolean
  created_at: string
}

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data: isAdmin } = await context.supabase.rpc('has_role', {
    _user_id: context.userId,
    _role: 'admin',
  })
  if (!isAdmin) throw new Error('Forbidden')
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  return supabaseAdmin
}

/** Elenco completo delle regole antispam (solo admin). */
export const listSpamRules = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ rules: AdminSpamRule[] }> => {
    const admin = await assertAdmin(context as never)
    const { data, error } = await admin
      .from('spam_rules')
      .select('id, pattern, is_regex, weight, origin, hits, enabled, created_at')
      .order('created_at', { ascending: false })
      .limit(500)
    if (error) throw new Error(error.message)
    return { rules: (data ?? []) as AdminSpamRule[] }
  })

/** Aggiunge una regola antispam dal pannello admin. */
export const createSpamRule = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { pattern: string; weight?: number; isRegex?: boolean }) => {
    const pattern = String(input.pattern ?? '').trim().toLowerCase()
    if (pattern.length < 2 || pattern.length > 199) throw new Error('Pattern non valido (2-199 caratteri)')
    const weight = Math.max(1, Math.min(100, Math.round(input.weight ?? 30)))
    if (input.isRegex) {
      try {
        new RegExp(pattern)
      } catch {
        throw new Error('Espressione regolare non valida')
      }
    }
    return { pattern, weight, isRegex: Boolean(input.isRegex) }
  })
  .handler(async ({ data, context }) => {
    const admin = await assertAdmin(context as never)
    const { error } = await admin.from('spam_rules').insert({
      pattern: data.pattern,
      weight: data.weight,
      is_regex: data.isRegex,
      origin: 'manual',
      enabled: true,
    })
    if (error) throw new Error(error.message)
    return { ok: true }
  })

/** Attiva/disattiva o elimina una regola antispam. */
export const updateSpamRule = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; enabled?: boolean; remove?: boolean }) => {
    if (!input?.id) throw new Error('Regola mancante')
    return input
  })
  .handler(async ({ data, context }) => {
    const admin = await assertAdmin(context as never)
    if (data.remove) {
      const { error } = await admin.from('spam_rules').delete().eq('id', data.id)
      if (error) throw new Error(error.message)
      return { ok: true, removed: true }
    }
    const { error } = await admin
      .from('spam_rules')
      .update({ enabled: Boolean(data.enabled) })
      .eq('id', data.id)
    if (error) throw new Error(error.message)
    return { ok: true, removed: false }
  })
