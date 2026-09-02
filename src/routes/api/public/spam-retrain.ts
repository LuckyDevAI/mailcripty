import { createFileRoute } from '@tanstack/react-router'

// Riaddestramento giornaliero del filtro antispam.
// Chiamato da un'attività pianificata del database con bearer segreto.

export const Route = createFileRoute('/api/public/spam-retrain')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env['MAIL_CRON_SECRET']
        if (!secret) return new Response('Server configuration error', { status: 500 })
        if ((request.headers.get('authorization') ?? '') !== `Bearer ${secret}`) {
          return new Response('Unauthorized', { status: 401 })
        }

        const { runSpamRetrain } = await import('@/lib/spam-retrain.server')
        const result = await runSpamRetrain()
        return Response.json(result)
      },
    },
  },
})
