import { createFileRoute } from '@tanstack/react-router'
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth'

export const Route = createFileRoute('/api/public/ccc-monitor')({
  server: { handlers: { POST: async ({ request }) => {
    const failure = await authenticateCronRequest(request)
    if (failure) return failure
    const { checkCccNews } = await import('@/lib/ccc-monitor.server')
    try { return Response.json(await checkCccNews()) }
    catch { return Response.json({ ok: false }, { status: 503 }) }
  } } },
})
