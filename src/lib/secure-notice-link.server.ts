/** Bind a notice link to the stored thread token; never email a caller's host. */
export async function secureNoticeLink(link: string, tokenHash: string): Promise<string> {
  const parsed = new URL(link)
  const token = /^\/sicuro\/([A-Za-z0-9_-]+)$/.exec(parsed.pathname)?.[1]
  if (!token || parsed.search || parsed.hash) throw new Error('Link non valido')
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`token::${token}`))
  const actual = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('')
  if (actual !== tokenHash) throw new Error('Link non corrispondente alla cassetta sicura')
  return `https://mailcripty.com/sicuro/${token}`
}