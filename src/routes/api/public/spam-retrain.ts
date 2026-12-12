import { createFileRoute } from '@tanstack/react-router'
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth'

// Riaddestramento giornaliero del filtro antispam.
// Chiamato da un'attività pianificata gestita: la credenziale è della piattaforma, mai nel codice.

export const Route = createFileRoute('/api/public/spam-retrain')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request)
        if (authFailure) return authFailure

        const { runSpamRetrain } = await import('@/lib/spam-retrain.server')
        const result = await runSpamRetrain()
        return Response.json(result)
      },
    },
  },
})
