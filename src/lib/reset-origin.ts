/** Exact hosts allowed as the return destination of a password-reset link. */
const RESET_ORIGINS = [
  'https://mailcripty.com', 'https://www.mailcripty.com',
  'https://mailcripty.eu', 'https://www.mailcripty.eu',
  'https://mailcripty.app', 'https://www.mailcripty.app',
  'https://mailcripty.lovable.app',
  'https://id-preview--c5244509-6e45-49a7-88d0-e3405f23102c.lovable.app',
]

/** Never a caller-chosen subdomain: unknown origins fall back to the official site. */
export function resetOrigin(origin: string): string {
  if (RESET_ORIGINS.includes(origin) || /^http:\/\/localhost(:\d+)?$/.test(origin)) return origin
  return 'https://mailcripty.com'
}
