import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireActiveAccount } from '@/lib/active-account-middleware'
import { canonicalMailAddress, twinMailAddresses } from '@/lib/site-edition'

export type OrgDomain = {
  id: string
  domain: string
  status: 'pending' | 'active' | 'suspended'
  verified_at: string | null
}

export type OrgMember = {
  id: string
  user_id: string
  role: 'org_admin' | 'member'
  address: string
  status: 'active' | 'pending' | 'suspended'
  email: string | null
}

export type OrgSummary = {
  id: string
  name: string
  status: string
  myRole: 'org_admin' | 'member'
  domains: OrgDomain[]
  members: OrgMember[]
}

const domainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/, 'Dominio non valido')

const addressSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email()
  .max(320)

type Ctx = { supabase: any; userId: string }

async function assertOrgAdmin(context: Ctx, orgId: string) {
  const { data: ok } = await context.supabase.rpc('has_org_role', {
    _user_id: context.userId,
    _org_id: orgId,
    _role: 'org_admin',
  })
  const { data: isGlobalAdmin } = await context.supabase.rpc('has_role', {
    _user_id: context.userId,
    _role: 'admin',
  })
  if (!ok && !isGlobalAdmin) throw new Error('Forbidden')
}

/** Organizzazioni di cui l'utente fa parte, con domini e membri. */
export const getMyOrganizations = createServerFn({ method: 'GET' })
  .middleware([requireActiveAccount])
  .handler(async ({ context }): Promise<{ orgs: OrgSummary[] }> => {
    const supabase = (context as never as Ctx).supabase
    const userId = (context as never as Ctx).userId

    const { data: memberships, error } = await supabase
      .from('org_members')
      .select('org_id, role')
      .eq('user_id', userId)
    if (error) throw new Error(error.message)
    if (!memberships?.length) return { orgs: [] }

    const orgIds = memberships.map((m: { org_id: string }) => m.org_id)
    const [{ data: orgs }, { data: domains }, { data: members }] = await Promise.all([
      supabase.from('organizations').select('id, name, status').in('id', orgIds),
      supabase
        .from('org_domains')
        .select('id, org_id, domain, status, verified_at')
        .in('org_id', orgIds),
      supabase
        .from('org_members')
        .select('id, org_id, user_id, role, address, status')
        .in('org_id', orgIds),
    ])

    const emails = new Map<string, string>()
    if (members?.length) {
      // Memberships and visible colleagues above were checked with caller RLS.
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
      const { data: profiles } = await supabaseAdmin
        .from('profiles')
        .select('id, email')
        .in('id', members.map((m: { user_id: string }) => m.user_id))
      for (const p of profiles ?? []) emails.set(p.id as string, p.email as string)
    }

    const result: OrgSummary[] = (orgs ?? []).map((o: { id: string; name: string; status: string }) => ({
      id: o.id,
      name: o.name,
      status: o.status,
      myRole: (memberships.find((m: { org_id: string; role: string }) => m.org_id === o.id)?.role ??
        'member') as OrgSummary['myRole'],
      domains: (domains ?? [])
        .filter((d: { org_id: string }) => d.org_id === o.id)
        .map((d: OrgDomain & { org_id: string }) => ({
          id: d.id,
          domain: d.domain,
          status: d.status,
          verified_at: d.verified_at,
        })),
      members: (members ?? [])
        .filter((m: { org_id: string }) => m.org_id === o.id)
        .map((m: OrgMember & { org_id: string }) => ({
          id: m.id,
          user_id: m.user_id,
          role: m.role,
          address: m.address,
          status: m.status,
          email: emails.get(m.user_id) ?? null,
        })),
    }))
    return { orgs: result }
  })

/** L'amministratore aziendale aggiunge un dominio (in attesa di verifica). */
export const addOrgDomain = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((input: { orgId: string; domain: string }) => ({
    orgId: z.string().uuid().parse(input.orgId),
    domain: domainSchema.parse(input.domain),
  }))
  .handler(async ({ data, context }) => {
    await assertOrgAdmin(context as never as Ctx, data.orgId)
    const supabase = (context as never as Ctx).supabase
    const { error } = await supabase
      .from('org_domains')
      .insert({ org_id: data.orgId, domain: data.domain, status: 'pending' })
    if (error) throw new Error(error.message)
    return { ok: true }
  })

/** L'amministratore aziendale aggiunge un membro indicando l'email del suo account MailCripty. */
export const addOrgMember = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((input: { orgId: string; email: string; address: string }) => ({
    orgId: z.string().uuid().parse(input.orgId),
    email: addressSchema.parse(input.email),
    address: addressSchema.parse(input.address),
  }))
  .handler(async ({ data, context }) => {
    await assertOrgAdmin(context as never as Ctx, data.orgId)
    const supabase = (context as never as Ctx).supabase
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('email', data.email)
      .maybeSingle()
    if (!profile) {
      throw new Error('Nessun account MailCripty registrato con questa email.')
    }
    // Solo account con email confermata e corrispondente all'identità di accesso.
    {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
      const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(profile.id)
      const u = authUser?.user
      if (!u || !u.email_confirmed_at || (u.email ?? '').toLowerCase() !== data.email.toLowerCase()) {
        throw new Error('Account non verificato: il titolare deve confermare la propria email.')
      }
    }
    // Un indirizzo diverso dall'email confermata del titolare riceve posta altrui:
    // lo attiva solo un amministratore della piattaforma (vincolo anche nel database).
    const { data: isGlobalAdmin } = await supabase.rpc('has_role', {
      _user_id: (context as never as Ctx).userId,
      _role: 'admin',
    })
    const active = isGlobalAdmin === true || data.address === data.email
    const { error } = await supabase.from('org_members').insert({
      org_id: data.orgId,
      user_id: profile.id,
      role: 'member',
      address: data.address,
      status: active ? 'active' : 'pending',
    })
    if (error) throw new Error(error.message)
    return { ok: true, pending: !active }
  })

/** Approva, sospende o riattiva un membro. */
export const setOrgMemberStatus = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator(
    (input: { memberId: string; orgId: string; status: 'active' | 'pending' | 'suspended' }) => ({
      memberId: z.string().uuid().parse(input.memberId),
      orgId: z.string().uuid().parse(input.orgId),
      status: z.enum(['active', 'pending', 'suspended']).parse(input.status),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertOrgAdmin(context as never as Ctx, data.orgId)
    const supabase = (context as never as Ctx).supabase
    const { error } = await supabase
      .from('org_members')
      .update({ status: data.status })
      .eq('id', data.memberId)
      .eq('org_id', data.orgId)
    if (error) throw new Error(error.message)
    return { ok: true }
  })

/** Rimuove un membro dall'organizzazione. */
export const removeOrgMember = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((input: { memberId: string; orgId: string }) => ({
    memberId: z.string().uuid().parse(input.memberId),
    orgId: z.string().uuid().parse(input.orgId),
  }))
  .handler(async ({ data, context }) => {
    await assertOrgAdmin(context as never as Ctx, data.orgId)
    const supabase = (context as never as Ctx).supabase
    const { error } = await supabase
      .from('org_members')
      .delete()
      .eq('id', data.memberId)
      .eq('org_id', data.orgId)
    if (error) throw new Error(error.message)
    return { ok: true }
  })

/** Amministratore dell'organizzazione (o admin globale): attiva o sospende un dominio dopo la verifica DNS. */
export const setOrgDomainStatus = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator(
    (input: { domainId: string; status: 'pending' | 'active' | 'suspended' }) => ({
      domainId: z.string().uuid().parse(input.domainId),
      status: z.enum(['pending', 'active', 'suspended']).parse(input.status),
    }),
  )
  .handler(async ({ data, context }) => {
    const supabase = (context as never as Ctx).supabase
    const { data: domainRow, error: domainError } = await supabase
      .from('org_domains')
      .select('org_id, domain')
      .eq('id', data.domainId)
      .maybeSingle()
    if (domainError) throw new Error(domainError.message)
    if (!domainRow) throw new Error('Dominio non trovato')
    await assertOrgAdmin(context as never as Ctx, domainRow.org_id)

    // L'attivazione richiede sempre la verifica DNS lato server.
    if (data.status === 'active') {
      const check = await runDnsCheck(domainSchema.parse(domainRow.domain))
      if (!check.allOk) throw new Error('Verifica DNS non superata: configura MX, SPF e DMARC prima di attivare il dominio')
    }

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { error } = await (supabaseAdmin as any)
      .from('org_domains')
      .update({
        status: data.status,
        verified_at: data.status === 'active' ? new Date().toISOString() : null,
      })
      .eq('id', data.domainId)
    if (error) throw new Error(error.message)
    return { ok: true }
  })

/** Normalizza un indirizzo per confronti di utilizzo (stile Gmail su @mailcripty.com). */
function normalizeUsageKey(address: string): string {
  return canonicalMailAddress(address)
}

type UsageStat = { last: string | null; count: number }

/** Ultima attività e numero di messaggi per indirizzo dell'utente (su ~ultimi 1000 messaggi). */
async function addressUsage(userId: string): Promise<Map<string, UsageStat>> {
  const map = new Map<string, UsageStat>()
  const bump = (addr?: string | null, at?: string | null) => {
    if (!addr) return
    const key = normalizeUsageKey(addr)
    const cur = map.get(key) ?? { last: null, count: 0 }
    cur.count += 1
    if (at && (!cur.last || at > cur.last)) cur.last = at
    map.set(key, cur)
  }
  // Solo indirizzi e date del chiamante: servono anche a cassetta bloccata.
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const { data } = await supabaseAdmin
    .from('messages')
    .select('recipient_email, sender_email, external_address, created_at')
    .or(`recipient_id.eq.${userId},sender_id.eq.${userId}`)
    .order('created_at', { ascending: false })
    .limit(1000)
  for (const m of (data ?? []) as Array<{ recipient_email: string | null; sender_email: string | null; external_address: string | null; created_at: string | null }>) {
    bump(m['recipient_email'], m['created_at'])
    bump(m['sender_email'], m['created_at'])
    bump(m['external_address'], m['created_at'])
  }
  return map
}

function usageScore(usage: Map<string, UsageStat>, address: string): { last: number; count: number } {
  const stat = usage.get(normalizeUsageKey(address))
  return { last: stat?.last ? Date.parse(stat.last) : 0, count: stat?.count ?? 0 }
}

/** Tutti gli indirizzi che l'utente può usare come mittente, più usati/recenti prima. */
export const listMySenderAddresses = createServerFn({ method: 'GET' })
  .middleware([requireActiveAccount])
  .handler(async ({ context }): Promise<{ addresses: string[] }> => {
    const supabase = (context as never as Ctx).supabase
    const userId = (context as never as Ctx).userId
    const out = new Set<string>()

    const { data: profile } = await supabase
      .from('profiles')
      .select('email, mailcripty_address')
      .eq('id', userId)
      .maybeSingle()
    if (profile?.mailcripty_address) out.add(profile.mailcripty_address as string)
    else if (profile?.email) out.add((profile.email as string).toLowerCase())

    const { data: aliases } = await supabase
      .from('user_aliases')
      .select('address')
      .eq('user_id', userId)
      .eq('is_active', true)
    for (const a of aliases ?? []) out.add((a.address as string).toLowerCase())

    const { data: members } = await supabase
      .from('org_members')
      .select('address, org_id')
      .eq('user_id', userId)
      .eq('status', 'active')
    for (const m of members ?? []) {
      const domain = (m.address as string).split('@')[1] ?? ''
      const { data: dom } = await supabase
        .from('org_domains')
        .select('id')
        .eq('org_id', m.org_id)
        .eq('domain', domain)
        .eq('status', 'active')
        .maybeSingle()
      if (dom) out.add((m.address as string).toLowerCase())
    }

    {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
      const { aliasesSharedWith } = await import('@/lib/shared-aliases.server')
      for (const a of await aliasesSharedWith(supabaseAdmin, userId)) out.add(a)
    }

    const usage = await addressUsage(userId)
    const addresses = [...new Set([...out].flatMap(twinMailAddresses))]
    addresses.sort((x, y) => {
      const sx = usageScore(usage, x)
      const sy = usageScore(usage, y)
      if (sx.last !== sy.last) return sy.last - sx.last
      if (sx.count !== sy.count) return sy.count - sx.count
      return x.localeCompare(y)
    })
    return { addresses }
  })

/** Crea una nuova organizzazione con l'utente come amministratore aziendale. */
export const createOrganization = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((input: { name: string }) => ({
    name: z.string().trim().min(2).max(80).parse(input.name),
  }))
  .handler(async ({ data, context }) => {
    const supabase = (context as never as Ctx).supabase
    const userId = (context as never as Ctx).userId

    const { data: profile } = await supabase
      .from('profiles')
      .select('email, mailcripty_address')
      .eq('id', userId)
      .maybeSingle()
    const address = ((profile?.mailcripty_address ?? profile?.email) as string | undefined)?.toLowerCase()
    if (!address) throw new Error('Profilo non trovato')

    const { data: org, error } = await supabase
      .from('organizations')
      .insert({ name: data.name, owner_user_id: userId, status: 'active' })
      .select('id')
      .single()
    if (error) throw new Error(error.message)

    const { error: memberError } = await supabase.from('org_members').insert({
      org_id: org.id,
      user_id: userId,
      role: 'org_admin',
      address,
      status: 'active',
    })
    if (memberError) throw new Error(memberError.message)
    return { ok: true, orgId: org.id as string }
  })

/** Rimuove un dominio dall'organizzazione. */
export const removeOrgDomain = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((input: { domainId: string }) => ({
    domainId: z.string().uuid().parse(input.domainId),
  }))
  .handler(async ({ data, context }) => {
    const supabase = (context as never as Ctx).supabase
    const { data: row } = await supabase
      .from('org_domains')
      .select('org_id')
      .eq('id', data.domainId)
      .maybeSingle()
    if (!row) throw new Error('Dominio non trovato')
    await assertOrgAdmin(context as never as Ctx, row.org_id)
    const { error } = await supabase.from('org_domains').delete().eq('id', data.domainId)
    if (error) throw new Error(error.message)
    return { ok: true }
  })

export type DnsCheck = {
  domain: string
  mx: { ok: boolean; found: string[] }
  spf: { ok: boolean; found: string[] }
  dmarc: { ok: boolean; found: string[] }
  dkim: { ok: boolean; found: string[] }
  allOk: boolean
}

async function dohQuery(name: string, type: 'MX' | 'TXT'): Promise<string[]> {
  const res = await fetch(
    `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`,
    { headers: { accept: 'application/dns-json' } },
  )
  if (!res.ok) return []
  const json = (await res.json()) as { Answer?: Array<{ data: string; type: number }> }
  return (json.Answer ?? []).map((a) => a.data.replace(/^"|"$/g, '').replace(/" "/g, ''))
}

/** Verifica in tempo reale i record DNS necessari alla posta aziendale. */
export const checkDomainDns = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((input: { domain: string }) => ({ domain: domainSchema.parse(input.domain) }))
  .handler(async ({ data }): Promise<DnsCheck> => runDnsCheck(data.domain))

async function runDnsCheck(domain: string): Promise<DnsCheck> {
  const data = { domain }
  {
    const [mx, txt, dmarc, dkim] = await Promise.all([
      dohQuery(data.domain, 'MX'),
      dohQuery(data.domain, 'TXT'),
      dohQuery(`_dmarc.${data.domain}`, 'TXT'),
      dohQuery(`cf2024-1._domainkey.${data.domain}`, 'TXT'),
    ])
    const spf = txt.filter((t) => t.toLowerCase().startsWith('v=spf1'))
    const check = {
      domain: data.domain,
      mx: { ok: mx.some((m) => m.includes('mx.cloudflare.net')), found: mx },
      spf: { ok: spf.some((s) => s.includes('_spf.mx.cloudflare.net')), found: spf },
      dmarc: { ok: dmarc.some((d) => d.toLowerCase().startsWith('v=dmarc1')), found: dmarc },
      dkim: { ok: dkim.length > 0, found: dkim },
    }
    return { ...check, allOk: check.mx.ok && check.spf.ok && check.dmarc.ok }
  }
}

export type MyMailbox = {
  id: string | null
  address: string
  isActive: boolean
  primary: boolean
  lastActivity: string | null
  useCount: number
}

/** Caselle email dell'utente: attive prima, ordinate per utilizzo/attività recente; disattivate in fondo. */
export const listMyMailboxes = createServerFn({ method: 'GET' })
  .middleware([requireActiveAccount])
  .handler(async ({ context }): Promise<{ mailboxes: MyMailbox[] }> => {
    const { supabase, userId } = context as never as Ctx
    const { data: profile } = await supabase
      .from('profiles').select('email, mailcripty_address').eq('id', userId).maybeSingle()
    const { data: aliases } = await supabase
      .from('user_aliases').select('id, address, is_active').eq('user_id', userId).order('address')
    const list: MyMailbox[] = []
    const primary = (profile?.mailcripty_address ?? profile?.email ?? '') as string
    for (const address of primary ? twinMailAddresses(primary) : [])
      list.push({ id: null, address, isActive: true, primary: true, lastActivity: null, useCount: 0 })
    for (const a of aliases ?? [])
      for (const address of twinMailAddresses(a.address))
        list.push({ id: a.id, address, isActive: a.is_active !== false, primary: false, lastActivity: null, useCount: 0 })
    const usage = await addressUsage(userId)
    for (const b of list) {
      const stat = usage.get(normalizeUsageKey(b.address))
      b.lastActivity = stat?.last ?? null
      b.useCount = stat?.count ?? 0
    }
    list.sort((x, y) => {
      if (x.isActive !== y.isActive) return Number(y.isActive) - Number(x.isActive)
      const sx = usageScore(usage, x.address)
      const sy = usageScore(usage, y.address)
      if (sx.last !== sy.last) return sy.last - sx.last
      if (sx.count !== sy.count) return sy.count - sx.count
      if (x.primary !== y.primary) return Number(y.primary) - Number(x.primary)
      return x.address.localeCompare(y.address)
    })
    return { mailboxes: list }
  })

/** Attiva o disattiva un proprio alias (senza cancellarlo). */
export const setMyAliasActive = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), active: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { userId } = context as never as Ctx
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { data: row, error } = await supabaseAdmin
      .from('user_aliases')
      .update({ is_active: data.active })
      .eq('id', data.id)
      .eq('user_id', userId)
      .select('id')
      .maybeSingle()
    if (error) throw new Error(error.message)
    if (!row) throw new Error('Casella non trovata')
    return { ok: true }
  })
