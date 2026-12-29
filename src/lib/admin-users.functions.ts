import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireActiveAccount } from '@/lib/active-account-middleware'

type Ctx = { supabase: any; userId: string }

async function assertAdmin(context: Ctx) {
  const { data: isAdmin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' })
  if (!isAdmin) throw new Error('Forbidden')
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  return supabaseAdmin as any
}

async function emailOf(admin: any, id: string): Promise<string | null> {
  const { data } = await admin.from('profiles').select('email').eq('id', id).maybeSingle()
  return data?.email ?? null
}

async function audit(admin: any, ctx: Ctx, targetId: string | null, action: string, details: Record<string, unknown> = {}) {
  await admin.from('admin_audit_log').insert({
    actor_id: ctx.userId,
    actor_email: await emailOf(admin, ctx.userId),
    target_id: targetId,
    target_email: targetId ? await emailOf(admin, targetId) : (details['email'] as string | undefined) ?? null,
    action,
    details,
  })
}

const uid = z.string().uuid()

/** Administrative directory: never return private key material. */
export const adminProfileDirectory = createServerFn({ method: 'GET' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({ after: z.string().uuid().nullable() }).parse(d))
  .handler(async ({ data, context }): Promise<{ profiles: { id: string; email: string; created_at: string }[] }> => {
    const admin = await assertAdmin(context as never)
    let query = admin.from('profiles').select('id, email, created_at').order('id').limit(500)
    if (data.after) query = query.gt('id', data.after)
    const { data: profiles, error } = await query
    if (error) throw new Error('Elenco utenti non disponibile')
    return { profiles: profiles ?? [] }
  })

/** Stato di sospensione di tutti gli account (solo admin). */
export const adminSuspendedIds = createServerFn({ method: 'GET' })
  .middleware([requireActiveAccount])
  .handler(async ({ context }) => {
    const admin = await assertAdmin(context as never)
    const { data } = await admin.from('account_moderation').select('user_id').eq('suspended', true)
    return { ids: ((data ?? []) as any[]).map((r) => r.user_id as string) }
  })

export const adminSetPlan = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) =>
    z.object({ userId: uid, tier: z.enum(['free', 'pro', 'top']), expiresAt: z.string().datetime().nullable() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const ctx = context as never as Ctx
    const admin = await assertAdmin(ctx)
    // Un amministratore non può assegnarsi da solo un piano a pagamento.
    if (data.userId === ctx.userId && data.tier !== 'free') throw new Error('Non puoi assegnare un piano a pagamento a te stesso')
    const expires = data.tier === 'free' ? null : data.expiresAt
    const { error } = await admin.from('user_plans').upsert({ user_id: data.userId, plan: data.tier, expires_at: expires }, { onConflict: 'user_id' })
    if (error) throw new Error(error.message)
    await audit(admin, ctx, data.userId, 'plan', { tier: data.tier, expires_at: expires })
    return { ok: true }
  })

export const adminSetRole = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({ userId: uid, role: z.enum(['user', 'manager', 'admin']) }).parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as never as Ctx
    const admin = await assertAdmin(ctx)
    if (data.userId === ctx.userId && data.role !== 'admin') throw new Error('Non puoi togliere il ruolo admin a te stesso')
    const { data: current } = await admin.from('user_roles').select('role').eq('user_id', data.userId)
    const has = new Set(((current ?? []) as any[]).map((r) => r.role as string))
    for (const r of ['admin', 'manager'] as const) {
      if (r === data.role && !has.has(r)) {
        const { error } = await admin.from('user_roles').insert({ user_id: data.userId, role: r })
        if (error) throw new Error(error.message)
      }
      if (r !== data.role && has.has(r)) {
        if (r === 'manager') await admin.from('shared_alias_assignments').delete().eq('manager_id', data.userId)
        await admin.from('user_roles').delete().eq('user_id', data.userId).eq('role', r)
      }
    }
    await audit(admin, ctx, data.userId, 'role', { role: data.role })
    return { ok: true }
  })

export const adminSetSuspended = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({ userId: uid, suspended: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as never as Ctx
    const admin = await assertAdmin(ctx)
    if (data.userId === ctx.userId) throw new Error('Non puoi sospendere te stesso')
    const { error: authError } = await admin.auth.admin.updateUserById(data.userId, { ban_duration: data.suspended ? '876000h' : 'none' })
    if (authError) throw new Error(authError.message)
    const { error } = await admin.from('account_moderation').upsert(
      { user_id: data.userId, suspended: data.suspended, updated_by: ctx.userId, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' },
    )
    if (error) throw new Error(error.message)
    await audit(admin, ctx, data.userId, data.suspended ? 'suspend' : 'unsuspend')
    return { ok: true }
  })

export const adminSendPasswordReset = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({ userId: uid }).parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as never as Ctx
    const admin = await assertAdmin(ctx)
    const email = await emailOf(admin, data.userId)
    if (!email) throw new Error('Utente senza email')
    const { error } = await admin.auth.resetPasswordForEmail(email, { redirectTo: 'https://mailcripty.com/reset-password' })
    if (error) throw new Error(error.message)
    await audit(admin, ctx, data.userId, 'password_reset')
    return { ok: true }
  })

export const adminInviteUser = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({ email: z.string().trim().email().max(254) }).parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as never as Ctx
    const admin = await assertAdmin(ctx)
    const { data: res, error } = await admin.auth.admin.inviteUserByEmail(data.email.toLowerCase(), {
      redirectTo: 'https://mailcripty.com/reset-password',
    })
    if (error) throw new Error(error.message)
    await audit(admin, ctx, res?.user?.id ?? null, 'invite', { email: data.email.toLowerCase() })
    return { ok: true }
  })

export const adminDeleteUser = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({ userId: uid, confirmEmail: z.string() }).parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as never as Ctx
    const admin = await assertAdmin(ctx)
    if (data.userId === ctx.userId) throw new Error('Non puoi eliminare il tuo account da qui')
    const email = await emailOf(admin, data.userId)
    if (!email || email.toLowerCase() !== data.confirmEmail.trim().toLowerCase()) throw new Error('Email di conferma non corrispondente')
    await audit(admin, ctx, data.userId, 'delete')
    const { error } = await admin.auth.admin.deleteUser(data.userId)
    await admin.from('account_deletion_logs').insert({
      user_id: data.userId,
      email,
      reason: 'admin',
      status: error ? `failed: ${error.message}` : 'completed (admin)',
    })
    if (error) throw new Error(error.message)
    return { ok: true }
  })

export type AdminUserDetails = {
  email: string
  lastSignIn: string | null
  emailConfirmed: boolean
  mfaFactors: number
  messages: number
  attachments: number
  attachmentBytes: number
  aliases: string[]
  orgs: string[]
}

export const adminUserDetails = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({ userId: uid }).parse(d))
  .handler(async ({ data, context }): Promise<AdminUserDetails> => {
    const admin = await assertAdmin(context as never)
    const id = data.userId
    const [{ data: u }, sent, recv, { data: atts }, { data: aliases }, { data: orgs }] = await Promise.all([
      admin.auth.admin.getUserById(id),
      admin.from('messages').select('id', { count: 'exact', head: true }).eq('sender_id', id),
      admin.from('messages').select('id', { count: 'exact', head: true }).eq('recipient_id', id),
      admin.from('attachments').select('size_bytes').eq('owner_id', id).limit(5000),
      admin.from('user_aliases').select('address').eq('user_id', id).eq('is_active', true).order('address'),
      admin.from('org_members').select('address, organizations(name)').eq('user_id', id),
    ])
    const user = u?.user
    const { data: mf } = await admin.auth.admin.mfa.listFactors({ userId: id }).catch(() => ({ data: null }))
    const attRows = (atts ?? []) as any[]
    return {
      email: user?.email ?? '',
      lastSignIn: user?.last_sign_in_at ?? null,
      emailConfirmed: Boolean(user?.email_confirmed_at),
      mfaFactors: ((mf?.factors ?? user?.factors ?? []) as any[]).filter((f) => f.status === 'verified').length,
      messages: (sent.count ?? 0) + (recv.count ?? 0),
      attachments: attRows.length,
      attachmentBytes: attRows.reduce((s, r) => s + Number(r.size_bytes ?? 0), 0),
      aliases: ((aliases ?? []) as any[]).map((a) => a.address),
      orgs: ((orgs ?? []) as any[]).map((o) => `${o.organizations?.name ?? '—'} (${o.address})`),
    }
  })
