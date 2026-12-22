import { createFileRoute } from '@tanstack/react-router'
export const Route = createFileRoute('/api/attachment')({
  server: { handlers: { GET: async ({ request }) => {
    try {
      const { downloadStoredAttachment } = await import('@/lib/attachment-download.server')
      return await downloadStoredAttachment(request)
    } catch { return new Response('Allegato temporaneamente non disponibile', { status: 503, headers: { 'cache-control': 'no-store' } }) }
  } } },
})
