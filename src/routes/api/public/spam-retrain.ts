import { createFileRoute } from '@tanstack/react-router'

// Riaddestramento giornaliero del filtro antispam.
// Chiamato da un'attività pianificata del database con bearer segreto.

export const Route = createFileRoute('/api/public/spam-retrain')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secrets = [
          process.env['CRON_SHARED_SECRET'],
          process.env['MAIL_CRON_SECRET'],
          process.env['MAIL_CRON_SECRET_V2'],
        ].filter(Boolean) as string[]
        if (secrets.length === 0) {
          return new Response('Server configuration error', { status: 500 })
        }
        const auth = request.headers.get('authorization') ?? ''
        if (!secrets.some((s) => auth === `Bearer ${s}`)) {
          return new Response('Unauthorized', { status: 401 })
        }

        const { runSpamRetrain } = await import('@/lib/spam-retrain.server')
        const result = await runSpamRetrain()
        return Response.json(result)
      },
    },
  },
})
