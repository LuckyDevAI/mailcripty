import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { timingSafeEqual } from 'crypto';
import { EmailAPIError } from '@lovable.dev/email-js';
import { isMailCriptyAddress } from '@/lib/site-edition';

// Invio di email per un'applicazione esterna collegata (sito, script, campagne).
// Chiamato SOLO dal server del cliente con un token segreto: la pagina del sito
// non deve mai contenere il token.
//
//   POST https://mailcripty.com/api/public/send
//   Authorization: Bearer <token>
//   Content-Type: application/json
//   { "to": "cliente@esempio.com", "subject": "...", "body": "...",
//     "appName": "Il mio sito", "replyTo": "supporto@esempio.com",
//     "from": "campagne@mailcripty.com", "fromName": "Campagne" }

const MAX_PER_HOUR = 10;
const MAX_GLOBAL_PER_HOUR = 150;
const WINDOW_MS = 60 * 60 * 1000;

/** Mittenti autorizzati per le applicazioni esterne. */
const ALLOWED_FROM = ['campagne@mailcripty.com'] as const;

/** Freno best-effort contro i cicli impazziti: ogni invocazione isolated ha il suo conteggio. */
const buckets = new Map<string, number[]>();
function withinLimit(key: string) {
  const now = Date.now();
  const list = (buckets.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= (key === 'global' ? MAX_GLOBAL_PER_HOUR : MAX_PER_HOUR)) return false;
  list.push(now);
  buckets.set(key, list);
  if (buckets.size > 500) {
    for (const [k, v] of buckets) if (!v.length || now - (v.at(-1) ?? 0) > WINDOW_MS) buckets.delete(k);
  }
  return true;
}

function tokenMatches(authHeader: string, expected: string) {
  const given = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!given || given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

function recipientAllowed(to: string) {
  const raw = process.env['PUBLIC_SEND_ALLOWED_RECIPIENTS'] ?? '';
  const entries = raw.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (!entries.length) return false;
  const domain = '@' + (to.split('@')[1] ?? '');
  return entries.some((e) => (e.startsWith('@') ? e === domain : e === to));
}

const schema = z.object({
  to: z.string().trim().toLowerCase().email().max(255),
  subject: z.string().trim().min(1).max(200).regex(/^[^\r\n<>]*$/),
  body: z.string().trim().min(1).max(5000).refine((b) => !/<[a-z!\/]/i.test(b), 'HTML non consentito'),
  appName: z.string().trim().max(80).optional(),
  replyTo: z.string().trim().toLowerCase().email().max(320).optional(),
  from: z.enum(ALLOWED_FROM).optional(),
  fromName: z.string().trim().max(80).optional(),
});

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json',
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'authorization, content-type',
      'access-control-allow-methods': 'POST, OPTIONS',
    },
  });

export const Route = createFileRoute('/api/public/send')({
  server: {
    handlers: {
      OPTIONS: () => new Response(null, { status: 204 }),
      POST: async ({ request }) => {
        const expected = process.env['MAILCRIPTY_API_TOKEN'] ?? process.env['APP_SEND_TOKEN'];
        if (!expected) return json({ error: 'Invio non ancora attivato' }, 503);
        if (!tokenMatches(request.headers.get('authorization') ?? '', expected)) {
          return json({ error: 'Token non valido' }, 401);
        }

        let payload: unknown;
        try {
          payload = await request.json();
        } catch {
          return json({ error: 'Serve un corpo JSON' }, 400);
        }
        const parsed = schema.safeParse(payload);
        if (!parsed.success) {
          return json({ error: 'Dati non validi', details: parsed.error.issues.map((i) => i.message) }, 400);
        }
        const { to, subject, body, appName, replyTo, from, fromName } = parsed.data;

        // La posta verso gli account MailCripty passa dall'app: qui resta cifrata end-to-end.
        if (isMailCriptyAddress(to)) {
          return json({ error: 'Indirizzo MailCripty: usa la Cassetta Postale' }, 400);
        }
        // Solo destinatari autorizzati dal proprietario: il token non permette di
        // scrivere a chiunque. Elenco in PUBLIC_SEND_ALLOWED_RECIPIENTS
        // (indirizzi completi o domini con @, separati da virgola).
        if (!recipientAllowed(to)) {
          return json({ error: 'Destinatario non autorizzato per questo token' }, 403);
        }
        // Freno globale: al massimo 150 invii all'ora su tutto il sistema, indipendentemente dal destinatario.
        if (!withinLimit('global')) return json({ error: 'Limite orario di invio raggiunto, riprova più tardi' }, 429);
        if (!withinLimit(to)) return json({ error: 'Troppe email a questo indirizzo' }, 429);

        const { sendTemplateEmail } = await import('@/lib/email-templates/send-email');
        try {
          const result = await sendTemplateEmail('app-message', to, {
            templateData: { appName, subject, body },
            idempotencyKey: `app-send-${crypto.randomUUID()}`,
            ...(replyTo ? { replyTo } : {}),
            ...(from ? { fromAddress: from } : {}),
            ...(fromName ? { fromName } : {}),
          });

          if (!result.sent) return json({ sent: false, reason: result.reason }, 200);
          return json({ sent: true }, 200);
        } catch (error) {
          if (error instanceof EmailAPIError) {
            console.error('app send rejected', error.code, error.status, error.message);
            return json({ sent: false, error: 'Invio rifiutato dal servizio email', code: error.code }, 502);
          }
          throw error;
        }
      },
    },
  },
});
