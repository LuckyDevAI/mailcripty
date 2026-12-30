import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { mlKemKeyOf } from '@/lib/hybrid-kem'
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

/** Per chi scrive: solo la chiave pubblica dell'alias, mai chi lo legge né quanti sono. */
export const getSharedAliasDeliveryKey = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({ address: z.string().trim().toLowerCase().email() }).parse(d))
  .handler(async ({ data }): Promise<{ shared: boolean; publicKeyJwk: string | null }> => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { sharedDelivery } = await import('@/lib/shared-aliases.server')
    const delivery = await sharedDelivery(supabaseAdmin, data.address)
    return { shared: Boolean(delivery), publicKeyJwk: delivery?.key?.publicKeyJwk ?? null }
  })

/** Alias del chiamante la cui chiave va creata o rigenerata, con i partecipanti (solo il titolare). */
export const getSharedAliasKeyWork = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .handler(async ({ context }): Promise<{ aliases: { aliasId: string; members: { id: string; public_key_jwk: string }[] }[] }> => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { currentAliasKey, groupMemberKeys, groupMembers, sharedAliasGroup } = await import('@/lib/shared-aliases.server')
    const { data: owned, error } = await (supabaseAdmin as any).from('shared_alias_assignments')
      .select('user_aliases!inner(address, user_id)').eq('user_aliases.user_id', context.userId)
    if (error) throw new Error('Condivisioni alias non disponibili')
    const addresses = new Set(((owned ?? []) as any[]).map((r) => String(r.user_aliases.address)))
    const aliases: { aliasId: string; members: { id: string; public_key_jwk: string }[] }[] = []
    for (const address of addresses) {
      const group = await sharedAliasGroup(supabaseAdmin, address)
      if (!group || group.ownerId !== context.userId) continue
      const current = await currentAliasKey(supabaseAdmin, group)
      if (current && mlKemKeyOf(current.publicKeyJwk)) continue
      const members = (await groupMemberKeys(supabaseAdmin, group))
        .flatMap((p) => (p.public_key_jwk ? [{ id: p.id, public_key_jwk: p.public_key_jwk }] : []))
      // Una chiave valida solo RSA si rinnova quando tutti i partecipanti hanno la chiave ibrida.
      if (current && !members.every((m) => mlKemKeyOf(m.public_key_jwk))) continue
      // Finché un partecipante non ha creato le proprie chiavi non potrebbe leggere: si riprova dopo.
      if (members.length === groupMembers(group).length) aliases.push({ aliasId: group.aliasId, members })
    }
    return { aliases }
  })

/** Salva la nuova chiave di un alias: pubblica in chiaro, privata solo cifrata per ogni partecipante. */
export const saveSharedAliasKey = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({
    aliasId: z.string().uuid(),
    publicKeyJwk: z.string().max(10000),
    wraps: z.array(z.object({ userId: z.string().uuid(), blob: blob.extend({ ciphertext: z.string().max(20_000) }) })).min(2).max(100),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { groupMemberKeys, groupMembers, publicKeyId, sharedAliasGroup } = await import('@/lib/shared-aliases.server')
    const admin = supabaseAdmin as any
    const { data: alias } = await admin.from('user_aliases').select('address').eq('id', data.aliasId).eq('user_id', context.userId).maybeSingle()
    const group = alias ? await sharedAliasGroup(admin, alias.address) : null
    if (!group || group.aliasId !== data.aliasId || group.ownerId !== context.userId) throw new Error('Alias non trovato')
    const keyId = await publicKeyId(data.publicKeyJwk)
    const wraps = new Map(data.wraps.map((w) => [w.userId, w.blob]))
    const profiles = await groupMemberKeys(admin, group)
    const members = groupMembers(group)
    let valid = data.wraps.length === members.length && wraps.size === members.length && profiles.length === members.length
    for (const p of profiles) {
      if (!p.public_key_jwk || wraps.get(p.id)?.keyId !== (await publicKeyId(p.public_key_jwk))) valid = false
    }
    if (!valid) throw new Error('I partecipanti dell’alias sono cambiati: riprova')
    const { data: key, error } = await admin.from('shared_alias_keys')
      .insert({ alias_id: data.aliasId, key_id: keyId, public_key_jwk: data.publicKeyJwk }).select('id').single()
    if (error) throw new Error('Chiave dell’alias non salvata')
    const { error: wrapError } = await admin.from('shared_alias_key_wraps').insert(data.wraps.map((w) => ({
      alias_key_id: key.id, user_id: w.userId, member_key_id: w.blob.keyId,
      iv: w.blob.iv, ciphertext: w.blob.ciphertext, encrypted_aes_key: w.blob.encryptedAesKey,
    })))
    if (wrapError) {
      await admin.from('shared_alias_keys').delete().eq('id', key.id)
      throw new Error('Chiave dell’alias non salvata')
    }
    return { ok: true }
  })

/** Salva in un'unica operazione le copie per i partecipanti; destinatari e mittente si ricontrollano qui. */
export const sendSharedAliasEncryptedMessage = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({
    address: z.string().trim().toLowerCase().email(),
    from: z.string().trim().toLowerCase().email().optional(),
    senderBlob: blob.nullable(),
    aliasBlob: blob,
    scheduledAt: z.string().datetime().nullable(),
    inReplyTo: z.string().uuid().nullable(),
    threadId: z.string().uuid().nullable(),
    hasAttachments: z.boolean(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { resolveOwnedSender } = await import('@/lib/sender-addresses.server')
    const sender = await resolveOwnedSender(context.supabase, context.userId, data.from)
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { groupMembers, sharedDelivery } = await import('@/lib/shared-aliases.server')
    const delivery = await sharedDelivery(supabaseAdmin, data.address)
    if (!delivery?.key || delivery.key.keyId !== data.aliasBlob.keyId) {
      throw new Error('La condivisione dell’alias è cambiata: riprova')
    }
    const primaryId = crypto.randomUUID()
    const threadId = data.threadId ?? primaryId
    const rows = groupMembers(delivery.group).map((userId) => {
      const primary = userId === delivery.group.ownerId
      return {
        id: primary ? primaryId : crypto.randomUUID(),
        // Solo la riga principale è nella posta inviata di chi scrive: le altre non le può vedere.
        sender_id: primary ? context.userId : null,
        recipient_id: userId,
        sender_email: sender,
        recipient_email: data.address,
        direction: 'internal',
        is_encrypted: true,
        iv: data.aliasBlob.iv,
        ciphertext: data.aliasBlob.ciphertext,
        encrypted_aes_key: data.aliasBlob.encryptedAesKey,
        key_id: data.aliasBlob.keyId,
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
    if (error) {
      // Il motivo può riguardare la casella di un partecipante: chi scrive non deve saperlo.
      console.error('shared alias delivery refused', error.message)
      throw new Error('Invio all’alias non riuscito: controlla il tuo spazio disponibile o riprova più tardi')
    }
    return { id: primaryId, thread_id: threadId }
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
