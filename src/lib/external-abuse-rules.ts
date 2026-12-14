/** Abuse rule for mail sent outside MailCripty: recipients stay free, the sender answers for complaints. */
export const COMPLAINT_WINDOW_DAYS = 30
export const COMPLAINT_PAUSE_THRESHOLD = 3

const DAY_MS = 24 * 60 * 60 * 1000

/** Complaints count from the start of the window, or from the admin's last reactivation when that is later. */
export function complaintCountSince(nowMs: number, resumedAt: string | null | undefined): string {
  const windowStart = nowMs - COMPLAINT_WINDOW_DAYS * DAY_MS
  const resumed = resumedAt ? new Date(resumedAt).getTime() : Number.NaN
  return new Date(Number.isFinite(resumed) && resumed > windowStart ? resumed : windowStart).toISOString()
}

export function shouldPauseExternalSending(complaints: number): boolean {
  return complaints >= COMPLAINT_PAUSE_THRESHOLD
}

export const EXTERNAL_SEND_PAUSED_MESSAGE =
  'Invio verso l’esterno sospeso per segnalazioni di spam: contatta l’assistenza. Ricezione e posta interna cifrata restano attive.'
