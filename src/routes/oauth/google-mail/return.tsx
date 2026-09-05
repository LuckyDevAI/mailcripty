import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

export const Route = createFileRoute('/oauth/google-mail/return')({
  ssr: false,
  head: () => ({
    meta: [
      { title: 'Collegamento Gmail — MAILCRIPTY' },
      {
        name: 'description',
        content: 'Finestra di completamento del collegamento tra il tuo account Google e MAILCRIPTY.',
      },
      { property: 'og:title', content: 'Collegamento Gmail — MAILCRIPTY' },
      {
        property: 'og:description',
        content: 'Completamento sicuro del collegamento con il tuo account Google.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: OAuthReturn,
})

function OAuthReturn() {
  const [message, setMessage] = useState('Completo il collegamento…')

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const notify = (
      type: 'appUserConnectorOAuthComplete' | 'appUserConnectorOAuthFailed',
      code?: string,
    ) => {
      window.opener?.postMessage(
        { type, connectorId: 'google_mail', code: code ?? null },
        window.location.origin,
      )
      window.close()
    }

    if (params.get('success') !== 'true') {
      setMessage(params.get('error') ?? 'Collegamento non completato.')
      notify('appUserConnectorOAuthFailed')
      return
    }
    const code = params.get('code')
    if (!code) {
      if (params.get('offline_access_allowed') === 'false') {
        notify('appUserConnectorOAuthComplete')
        return
      }
      setMessage('Collegamento concluso senza codice di scambio.')
      notify('appUserConnectorOAuthFailed')
      return
    }
    notify('appUserConnectorOAuthComplete', code)
  }, [])

  return (
    <main className="flex min-h-screen items-center justify-center px-6 text-center">
      <p className="font-mono text-sm text-muted-foreground">{message}</p>
    </main>
  )
}
