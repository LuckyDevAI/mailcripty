// Motore antispam a più livelli. Gira solo lato server.
// Livelli: 1) reputazione mittente/dominio 2) regole 3) somiglianza semantica 4) LLM.
import { supabaseAdmin } from '@/integrations/supabase/client.server'

const GATEWAY = 'https://ai.gateway.lovable.dev/v1'
const EMBEDDING_MODEL = 'openai/text-embedding-3-small'
const CLASSIFIER_MODEL = 'google/gemini-3.6-flash'

export type SpamVerdict = {
  score: number // 0-100
  isSpam: boolean
  suspicious: boolean
  reason: string
  embedding: number[] | null
}

export type SpamSettings = {
  enabled: boolean
  severity: 'permissive' | 'normal' | 'strict'
  blocklist: string[]
  safelist: string[]
}

/** Soglie (spam certo / sospetto) per livello di severità. */
function thresholds(severity: SpamSettings['severity']) {
  if (severity === 'permissive') return { spam: 85, suspect: 65 }
  if (severity === 'strict') return { spam: 55, suspect: 35 }
  return { spam: 70, suspect: 45 }
}

export function domainOf(address: string) {
  return address.toLowerCase().split('@')[1] ?? ''
}

export function normalizeText(text: string) {
  return text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, ' url ')
    .replace(/\d+/g, ' n ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 4000)
}

/** Parole significative di un messaggio, usate dall'apprendimento statistico. */
export function tokenize(text: string): string[] {
  const words = normalizeText(text)
    .split(/[^a-z0-9àèéìòù€$£]+/)
    .filter((w) => w.length >= 3 && w.length <= 24 && w !== 'url' && w !== 'n')
  return Array.from(new Set(words)).slice(0, 120)
}

/**
 * Punteggio bayesiano (0-100) dalle parole imparate dalle segnalazioni.
 * Non usa l'AI: funziona sempre, anche quando il gateway è in pausa.
 */
async function bayesScore(text: string): Promise<{ score: number; learned: number }> {
  const tokens = tokenize(text)
  if (tokens.length === 0) return { score: 0, learned: 0 }
  const { data } = await supabaseAdmin
    .from('spam_tokens')
    .select('token, weight, spam_count, ham_count')
    .in('token', tokens)
  const rows = (data ?? []) as {
    token: string
    weight: number
    spam_count: number
    ham_count: number
  }[]
  // Solo i termini con abbastanza osservazioni e chiaramente sbilanciati.
  const useful = rows
    .filter((r) => r.spam_count + r.ham_count >= 3)
    .map((r) => r.weight)
    .filter((w) => w >= 0.75 || w <= 0.25)
    .sort((a, b) => Math.abs(b - 0.5) - Math.abs(a - 0.5))
    .slice(0, 15)
  if (useful.length < 3) return { score: 0, learned: rows.length }

  // Combinazione di Fisher/Robinson semplificata: prodotto delle probabilità.
  let pSpam = 1
  let pHam = 1
  for (const w of useful) {
    pSpam *= w
    pHam *= 1 - w
  }
  const combined = pSpam / (pSpam + pHam || 1)
  return { score: Math.round(combined * 100), learned: useful.length }
}

/** Errore terminale del gateway AI: 402/403 mettono in pausa il lavoro pianificato. */
export class AiBlockedError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

async function gateway(path: string, body: unknown) {
  const key = process.env['LOVABLE_API_KEY']
  if (!key) throw new AiBlockedError(401, 'LOVABLE_API_KEY mancante')
  const res = await fetch(`${GATEWAY}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const text = await res.text()
    if (res.status === 402 || res.status === 403 || res.status === 401) {
      throw new AiBlockedError(res.status, text.slice(0, 300))
    }
    throw new Error(`AI gateway ${res.status}: ${text.slice(0, 300)}`)
  }
  return res.json() as Promise<any>
}

export async function embedText(text: string): Promise<number[]> {
  const json = await gateway('/embeddings', { model: EMBEDDING_MODEL, input: normalizeText(text) })
  return json.data[0].embedding as number[]
}

async function classifyWithLlm(subject: string, body: string, sender: string) {
  const json = await gateway('/chat/completions', {
    model: CLASSIFIER_MODEL,
    messages: [
      {
        role: 'system',
        content:
          'Sei un classificatore antispam per email. Rispondi solo in JSON con i campi score (0-100, quanto è probabile che sia spam), category (phishing|pubblicita|truffa|legittimo) e reason (motivazione in italiano, massimo 12 parole).',
      },
      {
        role: 'user',
        content: `Mittente: ${sender}\nOggetto: ${subject}\n\n${body.slice(0, 4000)}`,
      },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: {
        name: 'spam_verdict',
        strict: true,
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            score: { type: 'integer' },
            category: { type: 'string', enum: ['phishing', 'pubblicita', 'truffa', 'legittimo'] },
            reason: { type: 'string' },
          },
          required: ['score', 'category', 'reason'],
        },
      },
    },
  })
  const raw = json.choices?.[0]?.message?.content ?? '{}'
  const parsed = JSON.parse(raw) as { score?: number; category?: string; reason?: string }
  return {
    score: Math.max(0, Math.min(100, Math.round(parsed.score ?? 0))),
    category: parsed.category ?? 'legittimo',
    reason: parsed.reason ?? '',
  }
}

/** Regole del livello 2, tenute in cache di modulo per invocazione. */
let rulesCache: { at: number; rows: { pattern: string; weight: number; id: string }[] } | null = null

async function loadRules() {
  if (rulesCache && Date.now() - rulesCache.at < 60_000) return rulesCache.rows
  const { data } = await supabaseAdmin
    .from('spam_rules')
    .select('id, pattern, weight')
    .eq('enabled', true)
    .limit(300)
  const rows = (data ?? []) as { id: string; pattern: string; weight: number }[]
  rulesCache = { at: Date.now(), rows }
  return rows
}

export async function loadSpamSettings(userId: string): Promise<SpamSettings> {
  const { data } = await supabaseAdmin
    .from('user_settings')
    .select('spam_filter_enabled, spam_severity, spam_blocklist, spam_safelist')
    .eq('user_id', userId)
    .maybeSingle()
  const row = data as any
  return {
    enabled: row?.spam_filter_enabled ?? true,
    severity: (row?.spam_severity as SpamSettings['severity']) ?? 'normal',
    blocklist: (row?.spam_blocklist ?? []).map((v: string) => v.toLowerCase()),
    safelist: (row?.spam_safelist ?? []).map((v: string) => v.toLowerCase()),
  }
}

/** Contatti in rubrica e alias personali: mai spam. */
async function isTrustedSender(userId: string, sender: string) {
  const { data } = await supabaseAdmin
    .from('contacts')
    .select('id')
    .eq('user_id', userId)
    .ilike('address', sender)
    .maybeSingle()
  return Boolean(data)
}

export async function classifyIncoming(params: {
  userId: string
  /** Indirizzo a cui è arrivata l'email: può essere un alias condiviso. */
  recipient: string
  sender: string
  subject: string
  body: string
}): Promise<SpamVerdict> {
  const { userId, subject, body } = params
  const sender = params.sender.toLowerCase()
  const settings = await loadSpamSettings(userId)
  const empty: SpamVerdict = {
    score: 0,
    isSpam: false,
    suspicious: false,
    reason: '',
    embedding: null,
  }
  if (!settings.enabled) return empty

  const domain = domainOf(sender)
  if (settings.safelist.includes(sender) || settings.safelist.includes(domain)) return empty
  if (settings.blocklist.includes(sender) || settings.blocklist.includes(domain)) {
    return { score: 100, isSpam: true, suspicious: false, reason: 'Mittente bloccato', embedding: null }
  }
  if (await isTrustedSender(userId, sender)) return empty

  const limits = thresholds(settings.severity)
  const reasons: string[] = []
  let score = 0

  // Livello 1 — reputazione
  const { data: rep } = await supabaseAdmin
    .from('spam_reputation')
    .select('kind, value, score')
    .in('value', [sender, domain])
  for (const r of (rep ?? []) as { kind: string; value: string; score: number }[]) {
    if (r.score >= 80) {
      return {
        score: 100,
        isSpam: true,
        suspicious: false,
        reason: r.kind === 'domain' ? 'Dominio già segnalato come spam' : 'Mittente già segnalato',
        embedding: null,
      }
    }
    if (r.score > 0) {
      score += Math.round(r.score / 2)
      reasons.push('reputazione mittente bassa')
    }
    if (r.score < 0) score -= 20
  }

  // Livello 2 — regole
  const haystack = `${subject}\n${body}`
  for (const rule of await loadRules()) {
    try {
      if (new RegExp(rule.pattern, 'i').test(haystack)) {
        score += rule.weight
        reasons.push('schema sospetto nel testo')
        
      }
    } catch {
      // pattern non valido: ignorato
    }
  }
  if (body.trim().length < 5) {
    score += 10
    reasons.push('messaggio quasi vuoto')
  }

  // Livello 2b — parole apprese dalle segnalazioni (nessun costo AI)
  try {
    const bayes = await bayesScore(`${subject}\n${body}`)
    if (bayes.score >= 90) {
      score += 45
      reasons.push('parole tipiche dello spam segnalato')
    } else if (bayes.score >= 70) {
      score += 25
      reasons.push('parole tipiche dello spam segnalato')
    } else if (bayes.score > 0 && bayes.score <= 15) {
      score -= 15
    }
  } catch (e) {
    console.error('bayes score failed', e)
  }

  const dedup = Array.from(new Set(reasons))
  if (score >= limits.spam) {
    return {
      score: Math.min(100, score),
      isSpam: true,
      suspicious: false,
      reason: dedup.join(', '),
      embedding: null,
    }
  }

  // Livelli 3 e 4 — AI. Se il gateway è bloccato si degrada ai livelli precedenti.
  // Solo con il consenso esplicito di chi riceve l'email.
  let embedding: number[] | null = null
  const { spamAiAllowed } = await import('@/lib/spam-ai-consent.server')
  if (await spamAiAllowed(userId, params.recipient)) try {
    embedding = await embedText(`${subject}\n${body}`)
    const { data: matches } = await supabaseAdmin.rpc('match_spam_signatures', {
      query_embedding: embedding as unknown as string,
      match_count: 3,
    })
    const best = ((matches ?? []) as { similarity: number }[])[0]
    if (best && best.similarity >= 0.9) {
      return {
        score: 100,
        isSpam: true,
        suspicious: false,
        reason: 'Campagna spam già nota',
        embedding,
      }
    }
    if (best && best.similarity >= 0.8) {
      score += 30
      dedup.push('simile a spam già segnalato')
    }

    if (score < limits.spam) {
      const llm = await classifyWithLlm(subject, body, sender)
      score = Math.round(score * 0.4 + llm.score * 0.8)
      if (llm.category !== 'legittimo' && llm.reason) dedup.push(llm.reason)
    }
  } catch (e) {
    if (e instanceof AiBlockedError) {
      await pauseJob(`AI non disponibile (${e.status})`)
    } else {
      console.error('spam filter failed', e)
    }
  }

  score = Math.max(0, Math.min(100, score))
  return {
    score,
    isSpam: score >= limits.spam,
    suspicious: score >= limits.suspect && score < limits.spam,
    reason: Array.from(new Set(dedup)).join(', '),
    embedding,
  }
}

export async function pauseJob(reason: string) {
  await supabaseAdmin
    .from('spam_job_state')
    .update({ paused_reason: reason, paused_at: new Date().toISOString() })
    .eq('id', 'retrain')
}
