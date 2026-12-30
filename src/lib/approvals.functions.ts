import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireActiveAccount } from '@/lib/active-account-middleware'

type Ctx = { supabase: any; userId: string }

async function adminClient(context: Ctx) {
  const { data } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' })
  if (data !== true) throw new Error('Accesso riservato agli amministratori')
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  return supabaseAdmin
}

async function audit(admin: any, actorId: string, targetId: string, action: string, details: Record<string, string>) {
  const { data: people } = await admin.from('profiles').select('id, email').in('id', [actorId, targetId])
  const emailOf = (id: string) => people?.find((p: { id: string }) => p.id === id)?.email ?? null
  await admin.from('admin_audit_log').insert({
    actor_id: actorId, actor_email: emailOf(actorId), target_id: targetId, target_email: emailOf(targetId), action, details,
  })
}

/** Richieste in attesa: solo mittente e data delle segnalazioni, mai il testo delle email. */
export const listPendingApprovals = createServerFn({ method: 'GET' })
  .middleware([requireActiveAccount])
  .handler(async ({ context }) => {
    const admin = await adminClient(context as never as Ctx)
    const [reports, members] = await Promise.all([
      admin.from('spam_feedback').select('id, sender_email, created_at', { count: 'exact' })
        .eq('review_status', 'pending').order('created_at').order('id').limit(50),
      admin.from('org_members').select('id, address, user_id, organizations(name)', { count: 'exact' })
        .eq('status', 'pending').order('created_at').order('id').limit(50),
    ])
    if (reports.error || members.error) throw new Error('Richieste non disponibili')
    const ids = [...new Set((members.data ?? []).map((m) => m.user_id))]
    const { data: people } = ids.length
      ? await admin.from('profiles').select('id, email').in('id', ids)
      : { data: [] }
    const emails = new Map((people ?? []).map((p) => [p.id, p.email]))
    return {
      reportCount: reports.count ?? 0,
      reports: reports.data ?? [],
      memberCount: members.count ?? 0,
      members: (members.data ?? []).map((m) => ({
        id: m.id,
        address: m.address,
        org: m.organizations?.name ?? '',
        email: emails.get(m.user_id) ?? '',
      })),
    }
  })

/** Decide se una segnalazione può insegnare qualcosa al filtro di tutti. */
export const reviewSpamReport = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), approve: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as never as Ctx
    const admin = await adminClient(ctx)
    const { data: row, error } = await admin
      .from('spam_feedback')
      .update({
        review_status: data.approve ? 'approved' : 'rejected',
        reviewed_by: ctx.userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', data.id)
      .eq('review_status', 'pending')
      .select('id, user_id, message_id, sender_email, verdict')
      .maybeSingle()
    if (error) throw new Error('Decisione non salvata')
    if (!row) throw new Error('Segnalazione già esaminata')

    await audit(admin, ctx.userId, row.user_id, data.approve ? 'spam_report_approve' : 'spam_report_reject', {
      sender: row.sender_email,
    })
    if (data.approve) {
      const { applyFeedback } = await import('@/lib/spam-feedback.server')
      await applyFeedback({
        feedbackId: row.id,
        messageId: row.message_id,
        senderEmail: row.sender_email,
        verdict: row.verdict as 'spam' | 'ham',
      })
    }
    await admin.from('spam_feedback').update({ processed_at: new Date().toISOString() }).eq('id', row.id)
    return { ok: true }
  })

/** Approva o rifiuta un indirizzo aziendale richiesto da un'azienda. */
export const reviewOrgAddress = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), approve: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as never as Ctx
    const admin = await adminClient(ctx)
    const { data: member, error } = await admin
      .from('org_members').select('id, user_id, address').eq('id', data.id).eq('status', 'pending').maybeSingle()
    if (error) throw new Error('Richiesta non disponibile')
    if (!member) throw new Error('Richiesta già esaminata')

    if (data.approve) {
      const { data: owner } = await admin.auth.admin.getUserById(member.user_id)
      if (!owner?.user?.email_confirmed_at) {
        throw new Error('Account non verificato: il titolare deve confermare la propria email.')
      }
    }
    const query = data.approve
      ? admin.from('org_members').update({ status: 'active', address_approved: true })
      : admin.from('org_members').delete()
    // L'indirizzo deve essere ancora quello mostrato all'amministratore.
    const { data: done, error: saveError } = await query
      .eq('id', member.id).eq('status', 'pending').eq('address', member.address).select('id')
    if (saveError) throw new Error('Decisione non salvata')
    if (!done?.length) throw new Error('Richiesta già esaminata')
    await audit(admin, ctx.userId, member.user_id, data.approve ? 'org_address_approve' : 'org_address_reject', {
      address: member.address,
    })
    return { ok: true }
  })
