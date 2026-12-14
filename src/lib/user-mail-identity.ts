/** Domain the email service is allowed to show in the From header. */
const FROM_DOMAIN = 'mailcripty.com'
const SAFE_PART = /^[a-z0-9._+-]+$/

export type UserMailIdentity = { fromName: string; fromAddress?: string }

/**
 * Visible sender of mail written by a user: always marked "via MailCripty", never the
 * plain service name, so user mail cannot be mistaken for an official notification.
 */
export function userMailIdentity(senderAddress: string | null | undefined): UserMailIdentity {
  const address = (senderAddress ?? '').trim().toLowerCase()
  const at = address.lastIndexOf('@')
  const local = at > 0 ? address.slice(0, at) : ''
  const domain = at > 0 ? address.slice(at + 1) : ''
  if (!SAFE_PART.test(local) || !SAFE_PART.test(domain)) return { fromName: 'Utente via MailCripty' }
  if (domain === FROM_DOMAIN) return { fromName: `${local} via MailCripty`, fromAddress: address }
  return { fromName: `${local} (${domain}) via MailCripty` }
}
