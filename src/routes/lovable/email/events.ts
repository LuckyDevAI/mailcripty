import { createEmailWebhookHandler } from '@lovable.dev/email-js'
import { createFileRoute } from '@tanstack/react-router'

// Bounces and spam complaints for mail written by users reach the account that sent it.
export const Route = createFileRoute("/lovable/email/events")({
  server: {
    handlers: {
      POST: ({ request }) => {
        const apiKey = process.env['LOVABLE_API_KEY']
        if (!apiKey) {
          console.error('Missing required environment variables')
          return Response.json({ error: 'Server configuration error' }, { status: 500 })
        }
        const report = async (kind: 'bounce' | 'complaint', event: { event_id: string; data: { recipient: string; message_id: string } }) => {
          const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
          const { recordDeliveryReport } = await import('@/lib/user-mail.server')
          const result = await recordDeliveryReport(supabaseAdmin, {
            eventId: event.event_id,
            kind,
            providerMessageId: event.data.message_id,
            recipient: event.data.recipient,
            nowMs: Date.now(),
          })
          console.log('Email delivery report', { event_id: event.event_id, kind, attributed: Boolean(result.userId), paused: result.paused })
        }
        const handler = createEmailWebhookHandler({
          apiKey,
          on: {
            // Throwing makes Lovable retry the delivery.
            'email.bounced': (event) => report('bounce', event),
            'email.complaint': (event) => report('complaint', event),
          },
        })
        return handler(request)
      },
    },
  },
})
