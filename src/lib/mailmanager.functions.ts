import { createServerFn } from '@tanstack/react-start'
import { requireActiveAccount } from '@/lib/active-account-middleware'
import { twinMailAddresses } from '@/lib/site-edition'
import { COMPLAINT_WINDOW_DAYS } from '@/lib/external-abuse-rules'

export type ModerationState = {
  user_id: string
  suspended: boolean
  mail_frozen: boolean
  metadata_delivery: boolean
  external_send_paused: boolean
  note: string | null
  updated_at: string
}

/** Reclami spam e indirizzi inesistenti degli ultimi 30 giorni, per account. */
export type DeliveryReportCount = { user_id: string; complaints: number; bounces: number }

export type MetadataRecord = {
  id: string
  direction: string
  sender_email: string
  recipient_email: string
  created_at: string
  is_encrypted: boolean
  has_attachments: boolean
  status: string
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

/** Stato di moderazione di tutti gli account (solo admin). */
export const listAccountModeration = createServerFn({ method: 'GET' })
  .middleware([requireActiveAccount])
  .handler(async ({ context }): Promise<{ states: ModerationState[]; reports: DeliveryReportCount[] }> => {
    const admin = await assertAdmin(context as never)
    const { data, error } = await admin
      .from('account_moderation')
      .select('user_id, suspended, mail_frozen, metadata_delivery, external_send_paused, note, updated_at')
    if (error) throw new Error(error.message)
    const since = new Date(Date.now() - COMPLAINT_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString()
    const { data: rows, error: reportError } = await admin
      .from('external_delivery_reports').select('user_id, kind').gte('created_at', since).limit(5000)
    if (reportError) throw new Error(reportError.message)
    const counts = new Map<string, DeliveryReportCount>()
    for (const r of rows ?? []) {
      const c = counts.get(r.user_id) ?? { user_id: r.user_id, complaints: 0, bounces: 0 }
      if (r.kind === 'complaint') c.complaints += 1
      else c.bounces += 1
      counts.set(r.user_id, c)
    }
    return { states: (data ?? []) as ModerationState[], reports: [...counts.values()] }
  })

/** Attiva o disattiva sospensione, congelamento posta o consegna metadati. */
export const setAccountModeration = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator(
    (input: {
      userId: string
      field: 'suspended' | 'mail_frozen' | 'metadata_delivery' | 'external_send_paused'
      value: boolean
    }) => {
      const userId = String(input.userId ?? '')
      if (!/^[0-9a-f-]{36}$/i.test(userId)) throw new Error('Utente non valido')
      const allowed = ['suspended', 'mail_frozen', 'metadata_delivery', 'external_send_paused'] as const
      if (!allowed.includes(input.field)) throw new Error('Opzione non valida')
      return { userId, field: input.field, value: Boolean(input.value) }
    },
  )
  .handler(async ({ data, context }): Promise<{ state: ModerationState }> => {
    const admin = await assertAdmin(context as never)
    const { data: previous } = await admin
      .from('account_moderation')
      .select('suspended')
      .eq('user_id', data.userId)
      .maybeSingle()
    const payload = {
      user_id: data.userId,
      [data.field]: data.value,
      // La riattivazione azzera il conteggio dei reclami precedenti.
      ...(data.field === 'external_send_paused'
        ? { [data.value ? 'external_send_paused_at' : 'external_send_resumed_at']: new Date().toISOString() }
        : {}),
      updated_by: context.userId,
      updated_at: new Date().toISOString(),
    } as never
    const { data: row, error } = await admin
      .from('account_moderation')
      .upsert(payload, { onConflict: 'user_id' })
      .select('user_id, suspended, mail_frozen, metadata_delivery, external_send_paused, note, updated_at')
      .single()
    if (error) throw new Error(error.message)

    if (data.field === 'external_send_paused') {
      const { data: people } = await admin.from('profiles').select('id, email').in('id', [context.userId, data.userId])
      const emailOf = (id: string) => people?.find((p) => p.id === id)?.email ?? null
      await admin.from('admin_audit_log').insert({
        actor_id: context.userId,
        actor_email: emailOf(context.userId),
        target_id: data.userId,
        target_email: emailOf(data.userId),
        action: data.value ? 'external_send_pause' : 'external_send_resume',
      })
    }

    if (data.field === 'suspended') {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
      const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
        ban_duration: data.value ? '876000h' : 'none',
      })
      if (authError) {
        await supabaseAdmin
          .from('account_moderation')
          .update({ suspended: previous?.suspended ?? false, updated_at: new Date().toISOString() })
          .eq('user_id', data.userId)
        throw new Error(`Stato non applicato all’accesso: ${authError.message}`)
      }
    }
    return { state: row as ModerationState }
  })

/**
 * Consegna dei metadati: elenco di mittente, destinatario, data e stato.
 * Nessun contenuto: i messaggi restano cifrati end-to-end.
 */
export const exportAccountMetadata = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((input: { userId: string }) => {
    const userId = String(input.userId ?? '')
    if (!/^[0-9a-f-]{36}$/i.test(userId)) throw new Error('Utente non valido')
    return { userId }
  })
  .handler(
    async ({ data, context }): Promise<{ email: string; records: MetadataRecord[] }> => {
      const admin = await assertAdmin(context as never)
      const { data: state } = await admin
        .from('account_moderation')
        .select('metadata_delivery')
        .eq('user_id', data.userId)
        .maybeSingle()
      if (!state?.metadata_delivery) {
        throw new Error('Consegna metadati non abilitata per questo account')
      }
      const { data: profile } = await admin
        .from('profiles')
        .select('email')
        .eq('id', data.userId)
        .maybeSingle()
      const { data: rows, error } = await admin
        .from('messages')
        .select(
          'id, direction, sender_email, recipient_email, created_at, is_encrypted, has_attachments, status',
        )
        .or(`sender_id.eq.${data.userId},recipient_id.eq.${data.userId}`)
        .order('created_at', { ascending: false })
        .limit(5000)
      if (error) throw new Error(error.message)
      return {
        email: profile?.email ?? data.userId,
        records: (rows ?? []) as MetadataRecord[],
      }
    },
  )

export type AccountAlias = { user_id: string; address: string }

/** Alias di tutti gli account (solo admin). */
export const listAccountAliases = createServerFn({ method: 'GET' })
  .middleware([requireActiveAccount])
  .handler(async ({ context }): Promise<{ aliases: AccountAlias[] }> => {
    const admin = await assertAdmin(context as never)
    const { data, error } = await admin
      .from('user_aliases')
      .select('user_id, address')
      .order('address', { ascending: true })
    if (error) throw new Error(error.message)
    return { aliases: (data ?? []).flatMap((a) => twinMailAddresses(a.address).map((address) => ({ user_id: a.user_id, address }))) }
  })

export type OrgMembership = {
  user_id: string
  address: string
  status: string
  org_name: string
}

/** Appartenenze alle organizzazioni aziendali (solo admin). */
export const listOrgMemberships = createServerFn({ method: 'GET' })
  .middleware([requireActiveAccount])
  .handler(async ({ context }): Promise<{ memberships: OrgMembership[] }> => {
    const admin = await assertAdmin(context as never)
    const { data, error } = await admin
      .from('org_members')
      .select('user_id, address, status, org_id')
      .order('created_at', { ascending: true })
    if (error) throw new Error(error.message)
    const orgIds = [...new Set((data ?? []).map((m) => m.org_id))]
    const { data: orgs } = orgIds.length
      ? await admin.from('organizations').select('id, name').in('id', orgIds)
      : { data: [] }
    const orgNames = new Map((orgs ?? []).map((o) => [o.id, o.name]))
    return {
      memberships: (data ?? []).map((m) => ({
        user_id: m.user_id,
        address: m.address,
        status: m.status,
        org_name: orgNames.get(m.org_id) ?? '',
      })),
    }
  })

export type AuthorityRecord = MetadataRecord & { external_address: string | null; read_at: string | null }
export type AuthorityReport = {
  target: string
  generatedAt: string
  operator: string
  account: null | {
    id: string
    email: string
    created_at: string
    plan: string
    aliases: string[]
    orgAddresses: string[]
    moderation: { suspended: boolean; mail_frozen: boolean } | null
  }
  deletions: { created_at: string; status: string; ip: string | null; user_agent: string | null }[]
  records: AuthorityRecord[]
}

/**
 * Estrazione metadati per autorità (solo admin) da qualsiasi indirizzo email:
 * account interno, alias, indirizzo aziendale o esterno. Mai contenuti.
 */
export const extractAuthorityMetadata = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((input: { address: string }) => {
    const address = String(input.address ?? '').trim().toLowerCase()
    if (!/^[^\s@,()]+@[^\s@,()]+\.[^\s@,()]+$/.test(address) || address.length > 254) {
      throw new Error('Indirizzo email non valido')
    }
    return { address }
  })
  .handler(async ({ data, context }): Promise<AuthorityReport> => {
    const admin = await assertAdmin(context as never)
    const addr = data.address
    const { data: uid } = await admin.rpc('resolve_inbound_recipient', { _address: addr })
    let account: AuthorityReport['account'] = null
    let deletions: AuthorityReport['deletions'] = []
    const addresses = new Set<string>([addr])
    const userId = (uid as string | null) ?? null
    if (userId) {
      const [{ data: p }, { data: al }, { data: om }, { data: mod }, { data: plan }] = await Promise.all([
        admin.from('profiles').select('id, email, created_at, mailcripty_address').eq('id', userId).maybeSingle(),
        admin.from('user_aliases').select('address').eq('user_id', userId),
        admin.from('org_members').select('address').eq('user_id', userId),
        admin.from('account_moderation').select('suspended, mail_frozen').eq('user_id', userId).maybeSingle(),
        admin.rpc('current_plan', { _user_id: userId }),
      ])
      if (p) {
        account = {
          id: p.id,
          email: p.email,
          created_at: p.created_at,
          plan: String(plan ?? 'free'),
          aliases: (al ?? []).map((a) => a.address),
          orgAddresses: (om ?? []).map((m) => m.address),
          moderation: mod ?? null,
        }
        ;[p.email, p.mailcripty_address, ...account.aliases, ...account.orgAddresses]
          .filter(Boolean)
          .forEach((a) => addresses.add(String(a).toLowerCase()))
      }
    }
    const { data: del } = await admin
      .from('account_deletion_logs')
      .select('created_at, status, ip, user_agent, user_id, email')
      .or(userId ? `user_id.eq.${userId},email.eq.${addr}` : `email.eq.${addr}`)
      .order('created_at', { ascending: false })
    deletions = (del ?? []).map(({ created_at, status, ip, user_agent }) => ({ created_at, status, ip, user_agent }))

    const list = [...addresses].map((a) => `"${a.replace(/"/g, '')}"`).join(',')
    const filters = [
      `sender_email.in.(${list})`,
      `recipient_email.in.(${list})`,
      `external_address.in.(${list})`,
    ]
    if (userId) filters.push(`sender_id.eq.${userId}`, `recipient_id.eq.${userId}`)
    const { data: rows, error } = await admin
      .from('messages')
      .select('id, direction, sender_email, recipient_email, external_address, created_at, read_at, is_encrypted, has_attachments, status')
      .or(filters.join(','))
      .order('created_at', { ascending: true })
      .limit(10000)
    if (error) throw new Error(error.message)
    const { data: me } = await admin.from('profiles').select('email').eq('id', context.userId).maybeSingle()
    return {
      target: addr,
      generatedAt: new Date().toISOString(),
      operator: me?.email ?? context.userId,
      account,
      deletions,
      records: (rows ?? []) as AuthorityRecord[],
    }
  })
