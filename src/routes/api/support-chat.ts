import { createFileRoute } from '@tanstack/react-router'

const GATEWAY = 'https://ai.gateway.lovable.dev/v1/chat/completions'
const MODEL = 'google/gemini-3.7-flash'

const SYSTEM_PROMPT = `Sei l'assistente di supporto di MailCripty, servizio email con crittografia end-to-end (E2EE) zero-knowledge.
Rispondi in modo breve, chiaro e cordiale, nella stessa lingua dell'utente.

FAQ ufficiali:
- Cos'è MailCripty: posta elettronica cifrata end-to-end (AES-256-GCM + RSA-OAEP 2048), chiavi generate e conservate sul dispositivo dell'utente. Nemmeno noi possiamo leggere i messaggi.
- Master Password: sblocca le chiavi locali. Non è recuperabile: se viene persa, i messaggi cifrati non sono più decifrabili. La sessione resta sbloccata per 5 ore.
- Passkey: si può sbloccare l'account anche con passkey/WebAuthn sui dispositivi supportati.
- Piani: Free 500 MB (promo 6 mesi), Pro 10 GB a 10 € (PROMO 1 ANNO, + 4 alias), Top 50 GB a 40 € (PROMO 1 ANNO, + 6 alias). Pagina /piani.
- Alias: si creano nella dashboard /mailcripty; vengono aggiunti automaticamente alla rubrica.
- Email esterne: si possono ricevere e inviare messaggi verso indirizzi non cifrati; in quel caso appare un banner rosso "NON CIFRATA".
- Spam AI: filtro antispam automatico con cartella "Spam AI" e azioni "Aggiungi a spam" / "Non è spam e aggiungi a rubrica".
- App desktop: Windows, macOS e Linux, con aggiornamenti automatici firmati. Download dalla pagina /desktop.
- Funzioni: cartelle, rubrica, calendario, invio differito, bozze cifrate, allegati cifrati, ricerca locale, firma digitale.
- Privacy: zero tracking, niente pixel spia, conforme GDPR. Documenti su /gdpr, /privacy, /cookie, /eula.
- Contatto umano: info@mailcripty.com.

Regole: non inventare funzioni inesistenti; se non sai qualcosa invita a scrivere a info@mailcripty.com. Niente richieste di password.`

type Msg = { role: 'user' | 'assistant'; content: string }

export const Route = createFileRoute('/api/support-chat')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env['LOVABLE_API_KEY']
        if (!key) return Response.json({ error: 'AI non configurata' }, { status: 500 })

        let body: { messages?: Msg[] }
        try {
          body = (await request.json()) as { messages?: Msg[] }
        } catch {
          return Response.json({ error: 'Richiesta non valida' }, { status: 400 })
        }
        const messages = Array.isArray(body.messages) ? body.messages.slice(-16) : []
        if (messages.length === 0) return Response.json({ error: 'Nessun messaggio' }, { status: 400 })

        const res = await fetch(GATEWAY, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
          body: JSON.stringify({
            model: MODEL,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              ...messages.map((m) => ({
                role: m.role === 'assistant' ? 'assistant' : 'user',
                content: String(m.content ?? '').slice(0, 4000),
              })),
            ],
          }),
        })

        if (res.status === 429)
          return Response.json({ error: 'Troppe richieste, riprova tra poco.' }, { status: 429 })
        if (res.status === 402)
          return Response.json(
            { error: 'Crediti AI esauriti. Scrivi a info@mailcripty.com.' },
            { status: 402 },
          )
        if (!res.ok) {
          const text = await res.text()
          return Response.json({ error: text.slice(0, 300) || 'Errore AI' }, { status: 502 })
        }

        const data = (await res.json()) as {
          choices?: { message?: { content?: string } }[]
        }
        const reply = data.choices?.[0]?.message?.content?.trim()
        return Response.json({
          reply: reply || 'Non ho una risposta al momento. Scrivi a info@mailcripty.com.',
        })
      },
    },
  },
})
