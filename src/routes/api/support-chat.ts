import { createFileRoute } from '@tanstack/react-router'
import { createHmac, timingSafeEqual } from 'crypto'
import { clientIpFrom, verifyTurnstile } from '@/lib/turnstile.server'

const SESSION_MS = 30 * 60 * 1000

function hmac(key: string, value: string) {
  return createHmac('sha256', `support-chat:${key}`).update(value).digest('hex')
}
function sameHex(a: string, b: string) {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}
/** Sessione firmata rilasciata dopo il controllo anti-robot. */
function issueSession(key: string) {
  const exp = String(Date.now() + SESSION_MS)
  return `${exp}.${hmac(key, `session:${exp}`)}`
}
function validSession(key: string, session: unknown) {
  if (typeof session !== 'string') return false
  const [exp, sig] = session.split('.')
  if (!exp || !sig || Number(exp) < Date.now()) return false
  return sameHex(sig, hmac(key, `session:${exp}`))
}

const GATEWAY = 'https://ai.gateway.lovable.dev/v1/chat/completions'
const MODEL = 'google/gemini-3.7-flash'

const SYSTEM_PROMPT = `Sei l'assistente di supporto di MailCripty, servizio email con crittografia end-to-end (E2EE) zero-knowledge.
Rispondi in modo breve, chiaro e cordiale, nella stessa lingua dell'utente.

FAQ ufficiali:
- Cos'è MailCripty: posta elettronica cifrata end-to-end (AES-256-GCM + RSA-OAEP 2048), chiavi generate e conservate sul dispositivo dell'utente. Nemmeno noi possiamo leggere i messaggi.
- Master Password: sblocca le chiavi locali. Non è recuperabile: se viene persa, i messaggi cifrati non sono più decifrabili. La sessione resta sbloccata per 3 ore.
- Passkey: si può sbloccare l'account anche con passkey/WebAuthn sui dispositivi supportati.
- Piani (pagina /piani, prezzi annuali): Free 500 MB, 0 € (promo 3 mesi, nessun alias) "Per iniziare con la posta cifrata"; Pro 10 GB a 10 €/anno (PROMO 1 ANNO, fino a 4 alias, supporto prioritario) "Per un uso quotidiano personale"; Top 50 GB a 40 €/anno (PROMO 1 ANNO, fino a 10 alias, supporto dedicato) "Per Professionisti e Aziende"; Enterprise "Per Aziende e Organizzazioni oltre 100 utenti", prezzo su richiesta tramite /contatti o info@mailcripty.com.
- Acquisto Pro/Top: prima del pagamento si compila il modulo dati di fatturazione (privato: nome, codice fiscale, indirizzo; azienda: ragione sociale, P.IVA, SDI/PEC). Pagamenti gestiti da Paddle come Merchant of Record (imposte, fatture, ricevute). Venditore: Algeri Luca.
- Rimborsi: entro 14 giorni dall'acquisto, richiesta tramite paddle.net o info@mailcripty.com. Dettagli in /condizioni (sezione Rimborsi).
- Alias: si creano nella dashboard /dashboard o dalla Rubrica ("Aggiungi Alias"); si possono attivare/disattivare senza cancellarli (i disattivati finiscono in fondo e non ricevono né inviano). Vengono aggiunti automaticamente alla rubrica.
- Indirizzi @mailcripty.com: regole stile Gmail, i punti non contano e non sono ammessi trattini o underscore. Nei domini aziendali trattini e underscore sono ammessi.
- Domini aziendali (Enterprise): pagina /azienda per aggiungere il proprio dominio, vedere i record DNS da configurare (MX, SPF, DKIM, DMARC), verificarli, attivare il dominio e gestire membri e caselle.
- Menu "Accounts": a tendina, raggruppato per dominio, per scegliere con quale casella/alias leggere e inviare.
- Impostazioni (in /dashboard): lingua (11 lingue), font, temi (Default e Orange Moon), Esporta email, Importa email (.eml, cifrate localmente).
- Spazio: indicatore in dashboard; all'80% il titolare riceve un avviso via email, al massimo una volta a settimana.
- Sblocco automatico: ogni 3 ore la casella si blocca e va reinserita la Master Password (o usata la Passkey).
- Contatti: modulo su /contatti (protetto da Cloudflare Turnstile) oppure info@mailcripty.com.
- Trasparenza: nessuna informazione aggiuntiva oltre a quelle indicate. Nessuna backdoor, nessun accesso privilegiato, nessun meccanismo di decifratura lato server. Pagine /trasparenza, /sicurezza, /warrant-canary, /bug-bounty, /codice (codice crittografico open source).
- Lingue: il sito è disponibile in 11 lingue; i testi legali sono in italiano.
- Piattaforme: web e desktop (Windows, macOS, Linux). Non esiste un'app mobile: non promettere app iOS/Android. L'installer desktop chiede se aggiungere menu Programmi, icona sul desktop e avvio automatico (tutti sì di default); gli aggiornamenti sono automatici e silenziosi.

PROTEZIONI TECNICHE (dettaglio, puoi citarle su richiesta):
1) Crittografia end-to-end ibrida: contenuti e allegati cifrati con AES-256-GCM (IV casuale a 96 bit per ogni messaggio); la chiave AES di sessione è protetta con RSA-OAEP 2048 + SHA-256 per ciascun destinatario. Tutto avviene nel browser via Web Crypto API: il server riceve solo blob illeggibili.
2) Zero-knowledge: la coppia di chiavi RSA è generata sul dispositivo. La chiave privata viene cifrata con AES-256-GCM usando una chiave derivata dalla Master Password con PBKDF2-SHA256, 250.000 iterazioni e salt casuale a 128 bit. La Master Password non lascia mai il dispositivo e non è recuperabile.
3) Sblocco: Master Password oppure Passkey/WebAuthn (autenticazione a chiave pubblica resistente al phishing, con biometria/PIN del dispositivo). Sessione sbloccata max 3 ore, poi le chiavi vengono rimosse dalla memoria.
4) Verifica identità: fingerprint della chiave pubblica per confrontare i contatti ed evitare attacchi man-in-the-middle; firma digitale disponibile per i messaggi.
5) Content Security Policy stretta su ogni pagina (default-src 'self', object-src 'none', base-uri 'self', form-action 'self', whitelist minima per backend, pagamenti, font e advertising) contro XSS e injection di script.
6) HSTS in produzione: max-age 2 anni, includeSubDomains, preload; più upgrade-insecure-requests. Nessun traffico in chiaro.
7) Anti-clickjacking: frame-ancestors limitati + X-Frame-Options SAMEORIGIN. Inoltre X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin, Cross-Origin-Opener-Policy e Permissions-Policy che disattiva camera, microfono, geolocalizzazione e FLoC/interest-cohort.
8) Protezione CSRF sulle chiamate server e autenticazione con token bearer verificati lato server.
9) Database con Row Level Security: ogni riga è accessibile solo al proprietario autenticato; i ruoli sono su tabella separata con funzione security definer (nessuna escalation di privilegi).
10) Allegati: cifrati lato client prima dell'upload, con chiave AES protetta in RSA per ogni destinatario; lo storage contiene solo byte cifrati.
11) Posta esterna: se il destinatario o il mittente non è su MailCripty il messaggio non può essere E2EE e l'interfaccia mostra un banner rosso "NON CIFRATA". Nessuna ambiguità per l'utente.
12) Antispam AI lato server con cartella "Spam AI" e riaddestramento dal feedback utente, senza leggere contenuti cifrati.
13) Privacy: nessun tracking, nessun pixel spia, nessuna profilazione dei contenuti; conformità GDPR, cancellazione account e dati su richiesta.
14) App desktop firmata (Ed25519) con verifica della firma sugli aggiornamenti automatici: impedisce update manomessi.
15) Limiti onesti: la crittografia non protegge metadati come mittente/destinatario/orario, né un dispositivo già compromesso da malware. Subresource Integrity non è applicabile agli script di pagamento/advertising di terze parti perché si auto-aggiornano: sono confinati tramite CSP.

Regole: non inventare funzioni inesistenti; se non sai qualcosa invita a scrivere a info@mailcripty.com. Niente richieste di password.`

type Msg = { role: 'user' | 'assistant'; content: string; sig?: string }

export const Route = createFileRoute('/api/support-chat')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env['LOVABLE_API_KEY']
        if (!key) return Response.json({ error: 'AI non configurata' }, { status: 500 })

        let body: { messages?: Msg[]; token?: string; session?: string }
        try {
          body = (await request.json()) as { messages?: Msg[]; token?: string; session?: string }
        } catch {
          return Response.json({ error: 'Richiesta non valida' }, { status: 400 })
        }
        const raw = Array.isArray(body.messages) ? body.messages.slice(-16) : []
        // Le risposte dell'assistente sono accettate solo se firmate dal server.
        const messages = raw.filter((m) =>
          m?.role === 'assistant'
            ? typeof m.sig === 'string' && sameHex(m.sig, hmac(key, `reply:${String(m.content ?? '')}`))
            : m?.role === 'user',
        )
        if (messages.length === 0 || messages[messages.length - 1]!.role !== 'user')
          return Response.json({ error: 'Nessun messaggio' }, { status: 400 })

        // Ogni richiesta richiede una sessione firmata, ottenuta superando il controllo anti-robot.
        let session = body.session
        if (!validSession(key, session)) {
          const verdict = await verifyTurnstile(body.token, clientIpFrom(request), request.headers.get('host'))
          if (!verdict.ok)
            return Response.json({ error: 'Verifica anti-robot non superata.' }, { status: 403 })
          session = issueSession(key)
        }

        const res = await fetch(GATEWAY, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
          body: JSON.stringify({
            model: MODEL,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              ...messages.map((m) => ({
                role: m.role,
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
          console.error('support-chat gateway', res.status, text.slice(0, 300))
          return Response.json({ error: 'Errore AI' }, { status: 502 })
        }

        const data = (await res.json()) as {
          choices?: { message?: { content?: string } }[]
        }
        const reply = data.choices?.[0]?.message?.content?.trim()
        const text = reply || 'Non ho una risposta al momento. Scrivi a info@mailcripty.com.'
        return Response.json({ reply: text, sig: hmac(key, `reply:${text}`), session })
      },
    },
  },
})
