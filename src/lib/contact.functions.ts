import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { z } from 'zod'

export const CONTACT_TOPICS = [
  'informazioni',
  'piani',
  'enterprise',
  'tecnico',
  'privacy',
  'migrazione',
] as const

export type ContactTopic = (typeof CONTACT_TOPICS)[number]

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  topic: z.enum(CONTACT_TOPICS),
  message: z.string().trim().min(10).max(2000),
  lang: z.string().trim().max(8).optional(),
  /** Campo trappola: deve restare vuoto. */
  company_website: z.string().max(200).optional(),
  turnstileToken: z.string().max(4096).optional(),
})

export type ContactInput = z.infer<typeof schema>

export type ContactResult =
  | { ok: true }
  | { ok: false; reason: 'captcha' | 'blocked' | 'mail' }

export const sendContactMessage = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => schema.parse(data))
  .handler(async ({ data }): Promise<ContactResult> => {
    // Robot che compilano ogni campo del modulo.
    if (data.company_website && data.company_website.trim().length > 0) {
      return { ok: false, reason: 'blocked' }
    }

    const { verifyTurnstile, clientIpFrom } = await import('@/lib/turnstile.server')
    const request = getRequest()
    const verdict = await verifyTurnstile(data.turnstileToken, clientIpFrom(request), request.headers.get('host'))
    if (!verdict.ok) return { ok: false, reason: 'captcha' }

    try {
      const { sendTemplateEmail } = await import('@/lib/email-templates/send-email')
      await sendTemplateEmail('contact', 'info@mailcripty.com', {
        templateData: {
          name: data.name,
          email: data.email,
          topic: data.topic,
          message: data.message,
          lang: data.lang ?? '',
        },
        replyTo: data.email,
      })
      return { ok: true }
    } catch (e) {
      console.error('contact email failed', e)
      return { ok: false, reason: 'mail' }
    }
  })
