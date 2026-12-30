import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { z } from 'zod'
import { requireActiveAccount } from '@/lib/active-account-middleware'

type Ctx = { userId: string; claims: Record<string, unknown> }

/**
 * Prova di sblocco: il server cifra un numero casuale con la chiave pubblica dell'account
 * e solo chi ha aperto la chiave privata con la Master Password può restituirlo.
 * Password e chiave privata non lasciano mai il dispositivo.
 */
export const beginVaultUnlock = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .handler(async ({ context }) => {
    const { userId, claims } = context as never as Ctx
    const { issueVaultChallenge } = await import('@/lib/vault-proof.server')
    return { challenge: await issueVaultChallenge(userId, claims['session_id']) }
  })

export const completeVaultUnlock = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => z.object({ answer: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data, context }) => {
    const { userId, claims } = context as never as Ctx
    const { acceptVaultAnswer } = await import('@/lib/vault-proof.server')
    const request = getRequest()
    const host = request.headers.get('host') ?? new URL(request.url).host
    return { ok: await acceptVaultAnswer(userId, claims['session_id'], data.answer, host) }
  })

export const endVaultUnlock = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .handler(async ({ context }) => {
    const { userId, claims } = context as never as Ctx
    const { closeVaultSession } = await import('@/lib/vault-proof.server')
    await closeVaultSession(userId, claims['session_id'])
    return { ok: true }
  })
