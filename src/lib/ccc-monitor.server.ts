import { CCC_FEED_URL, parseCccFeed } from './ccc-feed'

export async function checkCccNews() {
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server')
  try {
    const { data: state, error: stateError } = await db.from('ccc_monitor_state').select('initialized_at').eq('id', true).single()
    if (stateError) throw stateError
    const response = await fetch(CCC_FEED_URL, { signal: AbortSignal.timeout(3500), redirect: 'error', headers: { Accept: 'application/rdf+xml, application/xml' } })
    if (!response.ok || !response.body) throw new Error('Feed non disponibile')
    // Bound the body while streaming, not after allocating an unbounded response.
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let xml = '', bytes = 0
    while (true) {
      const chunk = await reader.read()
      if (chunk.done) break
      bytes += chunk.value.byteLength
      if (bytes > 512_000) { await reader.cancel(); throw new Error('Feed troppo grande') }
      xml += decoder.decode(chunk.value, { stream: true })
    }
    xml += decoder.decode()
    const items = parseCccFeed(xml)
    const now = new Date().toISOString()
    const baseline = !state.initialized_at
    const { data: inserted, error } = await db.from('ccc_news').upsert(items.map(item => ({ ...item, is_new: !baseline, discovered_at: now })), { onConflict: 'url', ignoreDuplicates: true }).select('url')
    if (error) throw error
    const count = baseline ? 0 : (inserted?.length ?? 0)
    const { error: updateError } = await db.from('ccc_monitor_state').update({ initialized_at: state.initialized_at ?? now, last_checked_at: now, last_new_count: count, last_error: null }).eq('id', true)
    if (updateError) throw updateError
    return { ok: true, newCount: count, baseline }
  } catch {
    await db.from('ccc_monitor_state').update({ last_error: 'Controllo CCC non riuscito. Le notizie precedenti sono conservate.' }).eq('id', true)
    throw new Error('Controllo CCC non riuscito')
  }
}
