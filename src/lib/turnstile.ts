// Cloudflare Turnstile — parte client (chiave pubblica del sito).
// Finché la chiave non è configurata il widget non viene mostrato e il modulo
// resta comunque protetto da campo trappola, limiti di invio e validazione.

// Chiave pubblica del sito (non è un segreto): può stare nel codice.
export const TURNSTILE_SITE_KEY: string =
  (import.meta.env['VITE_TURNSTILE_SITE_KEY'] as string | undefined) ||
  '0x4AAAAAAEpHaoY3h_KZefuQ'

export const TURNSTILE_ENABLED = TURNSTILE_SITE_KEY.length > 0

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

let scriptPromise: Promise<void> | null = null

type TurnstileApi = {
  render: (
    el: HTMLElement,
    opts: {
      sitekey: string
      callback: (token: string) => void
      'expired-callback'?: () => void
      'error-callback'?: () => void
      theme?: 'auto' | 'light' | 'dark'
      appearance?: 'always' | 'execute' | 'interaction-only'
    },
  ) => string
  reset: (id?: string) => void
  remove: (id: string) => void
}

function api(): TurnstileApi | undefined {
  return (window as unknown as { turnstile?: TurnstileApi }).turnstile
}

/** Carica una sola volta lo script di Cloudflare. */
export function loadTurnstile(): Promise<void> {
  if (!TURNSTILE_ENABLED) return Promise.resolve()
  if (typeof window === 'undefined') return Promise.resolve()
  if (api()) return Promise.resolve()
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('turnstile script failed'))
    document.head.appendChild(script)
  })
  return scriptPromise
}

/** Disegna il widget nel contenitore indicato; ritorna l'id per il reset. */
export async function renderTurnstile(
  el: HTMLElement,
  onToken: (token: string) => void,
): Promise<string | null> {
  await loadTurnstile()
  const ts = api()
  if (!ts) return null
  return ts.render(el, {
    sitekey: TURNSTILE_SITE_KEY,
    callback: onToken,
    'expired-callback': () => onToken(''),
    'error-callback': () => onToken(''),
    theme: 'auto',
  })
}

export function resetTurnstile(id: string | null) {
  if (!id) return
  api()?.reset(id)
}
