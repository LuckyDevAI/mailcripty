import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

/**
 * Verifica lato server del gettone anti-robot prima di creare un account.
 * Se il segreto Turnstile non è configurato la verifica viene saltata.
 */
export const verifySignupChallenge = createServerFn({ method: 'POST' })
  .inputValidator((input: { token?: string }) =>
    z.object({ token: z.string().max(4096).optional() }).parse(input),
  )
  .handler(async ({ data }) => {
    const { verifyTurnstile } = await import('@/lib/turnstile.server')
    const { getRequest } = await import('@tanstack/react-start/server')
    const verdict = await verifyTurnstile(data.token ?? null, null, getRequest().headers.get('host'))
    return { ok: verdict.ok, skipped: verdict.skipped }
  })
