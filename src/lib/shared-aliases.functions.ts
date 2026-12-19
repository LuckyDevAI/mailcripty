import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { envelopeKeyId } from '@/lib/message-envelope'
import { requireActiveAccount } from '@/lib/active-account-middleware'

type Ctx = { supabase: any; userId: string }

async function assertAdmin(context: Ctx) {
  const { data: isAdmin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' })
  if (!isAdmin) throw new Error('Forbidden')
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  return supabaseAdmin as any
}

export type ManagerCandidate = { id: string; email: string; isManager: boolean }
export type SharedAliasRow = { aliasId: string; address: string; managerIds: string[] }

/** Account, ruolo manager e assegnazioni degli alias dell'amministratore (solo admin). */
export const adminSharedAliasOverview = createServerFn({ method: 'GET' })
  .middleware([requireActiveAccount])
  .handler(async ({ context }): Promise<{ users: ManagerCandidate[]; aliases: SharedAliasRow[] }> => {
    const ctx = context as never as Ctx
    const admin = await assertAdmin(ctx)
    const [{ data: profiles }, { data: roles }, { data: aliases }, { data: assignments }] = await Promise.all([
      admin.from('profiles').select('id, email, mailcripty_address').order('email'),
      admin.from('user_roles').select('user_id').eq('role', 'manager'),
      admin.from('user_aliases').select('id, address').eq('user_id', ctx.userId).eq('is_active', true).order('address'),
      admin.from('shared_alias_assignments').select('alias_id, manager_id'),
    ])
    const managers = new Set(((roles ?? []) as any[]).map((r) => r.user_id as string))
    const byAlias = new Map<string, string[]>()
    for (const a of (assignments ?? []) as any[]) {
      byAlias.set(a.alias_id, [...(byAlias.get(a.alias_id) ?? []), a.manager_id])
    }
    return {
      users: ((profiles ?? []) as any[])
        .filter((p) => p.id !== ctx.userId)
        .map((p) => ({ id: p.id, email: String(p.mailcripty_address ?? p.email), isManager: managers.has(p.id) })),
      aliases: ((aliases ?? []) as any[]).map((a) => ({ aliasId: a.id, address: a.address, managerIds: byAlias.get(a.id) ?? [] })),
    }
  })

/** Nomina o revoca un manager (solo admin). La revoca rimuove anche le sue condivisioni. */
export const adminSetManager = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({ userId: z.string().uuid(), manager: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as never as Ctx
    const admin = await assertAdmin(ctx)
    if (data.manager) {
      const { data: existing } = await admin.from('user_roles').select('id').eq('user_id', data.userId).eq('role', 'manager').maybeSingle()
      if (!existing) {
        const { error } = await admin.from('user_roles').insert({ user_id: data.userId, role: 'manager' })
        if (error) throw new Error(error.message)
      }
    } else {
      await admin.from('shared_alias_assignments').delete().eq('manager_id', data.userId)
      const { error } = await admin.from('user_roles').delete().eq('user_id', data.userId).eq('role', 'manager')
      if (error) throw new Error(error.message)
    }
    return { ok: true }
  })

/** Assegna o toglie un alias dell'amministratore a un manager approvato (solo admin). */
export const adminSetAliasShare = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({ aliasId: z.string().uuid(), managerId: z.string().uuid(), shared: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as never as Ctx
    const admin = await assertAdmin(ctx)
    const { data: alias } = await admin.from('user_aliases').select('id').eq('id', data.aliasId).eq('user_id', ctx.userId).maybeSingle()
    if (!alias) throw new Error('Alias non trovato')
    if (data.shared) {
      const { data: role } = await admin.from('user_roles').select('id').eq('user_id', data.managerId).eq('role', 'manager').maybeSingle()
      if (!role) throw new Error('L’account non è un manager approvato')
      const { error } = await admin.from('shared_alias_assignments')
        .upsert({ alias_id: data.aliasId, manager_id: data.managerId, created_by: ctx.userId }, { onConflict: 'alias_id,manager_id' })
      if (error) throw new Error(error.message)
    } else {
      const { error } = await admin.from('shared_alias_assignments').delete().eq('alias_id', data.aliasId).eq('manager_id', data.managerId)
      if (error) throw new Error(error.message)
    }
    return { ok: true }
  })

/** Altri partecipanti di un alias condiviso con le loro chiavi pubbliche (solo per partecipanti). */
export const getSharedAliasPeers = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({ address: z.string().trim().toLowerCase().email() }).parse(d))
  .handler(async ({ data, context }): Promise<{ peers: { id: string; public_key_jwk: string }[] }> => {
    const ctx = context as never as Ctx
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { sharedAliasGroup, groupMembers } = await import('@/lib/shared-aliases.server')
    const group = await sharedAliasGroup(supabaseAdmin, data.address)
    if (!group) return { peers: [] }
    const members = groupMembers(group)
    if (!members.includes(ctx.userId)) return { peers: [] }
    const others = members.filter((m) => m !== ctx.userId)
    if (others.length === 0) return { peers: [] }
    const { data: rows } = await (supabaseAdmin as any).from('profiles').select('id, public_key_jwk').in('id', others)
    return { peers: ((rows ?? []) as any[]).filter((r) => r.public_key_jwk) }
  })

const blob = z.object({ iv: z.string().max(100), ciphertext: z.string().max(2_000_000), encryptedAesKey: z.string().max(5000), keyId: envelopeKeyId })

/** Only public encryption keys for the exact shared destination; no private profiles. */
export const getSharedAliasDeliveryTargets = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({ address: z.string().trim().toLowerCase().email() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { sharedDeliveryTargets } = await import('@/lib/shared-aliases.server')
    const delivery = await sharedDeliveryTargets(supabaseAdmin, data.address)
    return { targets: delivery?.targets ?? [] }
  })

/** Persist all encrypted inbox copies atomically; recheck recipients and sender server-side. */
export const sendSharedAliasEncryptedMessage = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({
    address: z.string().trim().toLowerCase().email(),
    from: z.string().trim().toLowerCase().email().optional(),
    senderBlob: blob.nullable(),
    copies: z.array(z.object({ userId: z.string().uuid(), publicKeyJwk: z.string().max(10000), blob })).min(1).max(100),
    scheduledAt: z.string().datetime().nullable(),
    inReplyTo: z.string().uuid().nullable(),
    threadId: z.string().uuid().nullable(),
    hasAttachments: z.boolean(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { resolveOwnedSender } = await import('@/lib/sender-addresses.server')
    const sender = await resolveOwnedSender(context.supabase, context.userId, data.from)
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { sharedDeliveryTargets } = await import('@/lib/shared-aliases.server')
    const delivery = await sharedDeliveryTargets(supabaseAdmin, data.address)
    if (!delivery) throw new Error('Le condivisioni dell’alias sono cambiate: riprova')
    const ids = new Set(data.copies.map((c) => c.userId))
    if (ids.size !== data.copies.length || ids.size !== delivery.targets.length ||
      delivery.targets.some((t) => !data.copies.some((c) => c.userId === t.id && c.publicKeyJwk === t.public_key_jwk))) {
      throw new Error('I destinatari o le chiavi dell’alias sono cambiati: riprova')
    }
    const primaryId = crypto.randomUUID()
    const threadId = data.threadId ?? primaryId
    const rows = data.copies.map((c) => {
      const primary = c.userId === delivery.group.ownerId
      return {
        id: primary ? primaryId : crypto.randomUUID(),
        // Only the primary row belongs in the sender's Sent folder. Peers get inbox-only rows.
        sender_id: primary ? context.userId : null,
        recipient_id: c.userId,
        sender_email: sender,
        recipient_email: data.address,
        direction: 'internal',
        is_encrypted: true,
        iv: c.blob.iv,
        ciphertext: c.blob.ciphertext,
        encrypted_aes_key: c.blob.encryptedAesKey,
        key_id: c.blob.keyId ?? null,
        sender_iv: primary ? data.senderBlob?.iv ?? null : null,
        sender_ciphertext: primary ? data.senderBlob?.ciphertext ?? null : null,
        sender_encrypted_aes_key: primary ? data.senderBlob?.encryptedAesKey ?? null : null,
        sender_key_id: primary ? data.senderBlob?.keyId ?? null : null,
        status: data.scheduledAt ? 'scheduled' : 'sent',
        scheduled_at: data.scheduledAt,
        in_reply_to: data.inReplyTo,
        thread_id: threadId,
        has_attachments: data.hasAttachments,
      }
    })
    const { error } = await (supabaseAdmin as any).from('messages').insert(rows)
    if (error) throw new Error(error.message)
    return { id: primaryId, thread_id: threadId, deliveries: rows.map((r) => ({ messageId: r.id, recipientId: r.recipient_id })) }
  })

/** Salva nella posta inviata degli altri partecipanti una copia cifrata con la loro chiave. */
export const storeSharedSentCopies = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({
    address: z.string().trim().toLowerCase().email(),
    recipientEmail: z.string().trim().toLowerCase().max(320),
    threadId: z.string().uuid().nullable().optional(),
    sourceMessageId: z.string().uuid(),
    copies: z.array(z.object({ userId: z.string().uuid(), blob })).max(50),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as never as Ctx
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { sharedAliasGroup, groupMembers } = await import('@/lib/shared-aliases.server')
    const group = await sharedAliasGroup(supabaseAdmin, data.address)
    if (!group) return { stored: 0 }
    const members = groupMembers(group)
    if (!members.includes(ctx.userId)) throw new Error('Forbidden')
    // Le copie devono corrispondere a un invio reale e recente del chiamante da questo alias.
    const { data: src } = await (supabaseAdmin as any)
      .from('messages')
      .select('id, sender_id, sender_email, recipient_email, thread_id, created_at')
      .eq('id', data.sourceMessageId)
      .maybeSingle()
    if (
      !src || src.sender_id !== ctx.userId ||
      String(src.sender_email).toLowerCase() !== data.address ||
      String(src.recipient_email).toLowerCase() !== data.recipientEmail ||
      Date.now() - new Date(src.created_at).getTime() > 10 * 60 * 1000
    ) throw new Error('Forbidden')
    const srcThread = (src.thread_id as string | null) ?? src.id
    const { count } = await (supabaseAdmin as any)
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .eq('thread_id', srcThread)
      .is('recipient_id', null)
      .neq('sender_id', ctx.userId)
      .gte('created_at', src.created_at)
    if ((count ?? 0) > 0) throw new Error('Copie già salvate')
    // Una sola copia per partecipante, sempre legata all'invio reale da cui proviene.
    if (new Set(data.copies.map((c) => c.userId)).size !== data.copies.length) throw new Error('Forbidden')
    const rows = data.copies
      .filter((c) => c.userId !== ctx.userId && members.includes(c.userId))
      .map((c) => ({
        sender_id: c.userId,
        recipient_id: null,
        sender_email: group.address,
        recipient_email: data.recipientEmail,
        direction: 'internal',
        is_encrypted: true,
        sender_iv: c.blob.iv,
        sender_ciphertext: c.blob.ciphertext,
        sender_encrypted_aes_key: c.blob.encryptedAesKey,
        sender_key_id: c.blob.keyId ?? null,
        status: 'sent',
        thread_id: srcThread,
        copied_from_message_id: src.id,
        read_at: new Date().toISOString(),
      }))
    if (rows.length === 0) return { stored: 0 }
    const { error } = await (supabaseAdmin as any).from('messages').insert(rows)
    if (error) throw new Error(error.message)
    return { stored: rows.length }
  })
