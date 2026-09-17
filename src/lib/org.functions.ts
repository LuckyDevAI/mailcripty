import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireActiveAccount } from '@/lib/active-account-middleware'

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
      const { data: profiles } = await supabase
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
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', data.email)
      .maybeSingle()
    if (!profile) {
      throw new Error('Nessun account MailCripty registrato con questa email.')
    }
    const { error } = await supabase.from('org_members').insert({
      org_id: data.orgId,
      user_id: profile.id,
      role: 'member',
      address: data.address,
      status: 'active',
    })
    if (error) throw new Error(error.message)
    return { ok: true }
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
      .select('org_id')
      .eq('id', data.domainId)
      .maybeSingle()
    if (domainError) throw new Error(domainError.message)
    if (!domainRow) throw new Error('Dominio non trovato')
    await assertOrgAdmin(context as never as Ctx, domainRow.org_id)

    const { error } = await supabase
      .from('org_domains')
      .update({
        status: data.status,
        verified_at: data.status === 'active' ? new Date().toISOString() : null,
      })
      .eq('id', data.domainId)
    if (error) throw new Error(error.message)
    return { ok: true }
  })

/** Tutti gli indirizzi che l'utente può usare come mittente. */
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

    return { addresses: [...out] }
  })
