export const CCC_FEED_URL = 'https://www.ccc.de/de/rss/updates.rdf'
export const CCC_SCHEDULE = '15 8 * * 4'
export type CccItem = { url: string; title: string; description: string; published_at: string | null }

function plain(value: string) {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(x[\da-f]+|\d+);/gi, (_, code: string) => {
      const n = code[0]?.toLowerCase() === 'x' ? parseInt(code.slice(1), 16) : Number(code)
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''
    }).replace(/&(amp|lt|gt|quot|apos);/g, (_, name: string) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[name] ?? '')
    .replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
}

export function parseCccFeed(xml: string): CccItem[] {
  if (xml.length > 512_000 || /<!DOCTYPE|<!ENTITY/i.test(xml) || !/<(?:rdf:RDF|rss)\b/.test(xml)) throw new Error('Feed CCC non valido')
  const result = new Map<string, CccItem>()
  const blocks = [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/g)]
  if (!blocks.length || blocks.length > 100) throw new Error('Feed CCC vuoto o troppo grande')
  for (const match of blocks) {
    const block = match[1] ?? ''
    const field = (tag: string) => plain(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`).exec(block)?.[1] ?? '')
    const url = new URL(field('link'))
    if (url.protocol !== 'https:' || url.hostname !== 'www.ccc.de' || url.port || url.username || url.password || !url.pathname.startsWith('/updates/')) throw new Error('Collegamento CCC non valido')
    url.hash = ''
    const title = field('title').slice(0, 500)
    if (!title) throw new Error('Titolo CCC mancante')
    const date = field('dc:date') || field('pubDate')
    result.set(url.href, { url: url.href, title, description: field('description').slice(0, 2000), published_at: date && Number.isFinite(Date.parse(date)) ? new Date(date).toISOString() : null })
  }
  return [...result.values()]
}
