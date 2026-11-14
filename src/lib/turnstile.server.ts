// Cloudflare Turnstile — verifica lato server del gettone inviato dal browser.
// Se il segreto non è configurato la verifica viene saltata (skipped: true),
// così le pagine restano funzionanti prima della configurazione.

const PROD_HOSTS = ['mailcripty.com', 'www.mailcripty.com', 'mailcripty.eu', 'www.mailcripty.eu', 'mailcripty.app', 'www.mailcripty.app', 'mailcripty.lovable.app']
const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export type TurnstileVerdict = {
  ok: boolean
  skipped: boolean
  errors?: string[]
}

export async function verifyTurnstile(
  token: string | undefined | null,
  ip?: string | null,
  host?: string | null,
): Promise<TurnstileVerdict> {
  let secret = process.env['TURNSTILE_SECRET_KEY']
  if (secret && host && !PROD_HOSTS.includes((host.split(':')[0] ?? '').toLowerCase()))
    secret = '1x0000000000000000000000000000000AA' // segreto di prova per le anteprime
  if (!secret) return { ok: true, skipped: true }
  if (!token) return { ok: false, skipped: false, errors: ['missing-input-response'] }

  const body = new URLSearchParams({ secret, response: token })
  if (ip) body.set('remoteip', ip)

  try {
    const res = await fetch(VERIFY_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
    })
    if (!res.ok) {
      console.error(`turnstile verify failed [${res.status}]: ${await res.text()}`)
      return { ok: false, skipped: false, errors: [`http-${res.status}`] }
    }
    const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] }
    return {
      ok: Boolean(data.success),
      skipped: false,
      ...(data['error-codes'] ? { errors: data['error-codes'] } : {}),
    }
  } catch (e) {
    console.error('turnstile verify error', e)
    return { ok: false, skipped: false, errors: ['network'] }
  }
}

/** Indirizzo IP del chiamante, se il proxy lo espone. */
export function clientIpFrom(request: Request): string | null {
  return (
    request.headers.get('cf-connecting-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    null
  )
}
