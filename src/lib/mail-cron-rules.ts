// Regole di tempo del job della posta: il job non gira ogni minuto e la notte è in pausa,
// quindi i controlli devono coprire l'intervallo fino al giro successivo.

const MINUTE_MS = 60_000;

/** Anticipo massimo accettato per i promemoria (12 ore). */
export const MAX_REMINDER_LOOKAHEAD_MINUTES = 720;

/** Quanto indietro si cercano i messaggi a cui rispondere in automatico: copre la pausa notturna. */
export const AUTOREPLY_LOOKBACK_MS = 12 * 60 * MINUTE_MS;

/** Legge dal corpo della richiesta di quanti minuti anticipare i promemoria (l'ultimo giro serale copre la notte). */
export function reminderLookaheadMinutes(body: unknown): number {
  if (!body || typeof body !== "object") return 0;
  const raw = (body as Record<string, unknown>)["reminderLookaheadMinutes"];
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw <= 0) return 0;
  return Math.min(Math.floor(raw), MAX_REMINDER_LOOKAHEAD_MINUTES);
}

/** Il promemoria parte se il suo orario cade entro il prossimo giro del job. */
export function reminderDue(
  startsAt: string,
  reminderMinutes: number,
  nowMs: number,
  lookaheadMinutes: number,
): boolean {
  const fireAt = new Date(startsAt).getTime() - reminderMinutes * MINUTE_MS;
  return nowMs + lookaheadMinutes * MINUTE_MS >= fireAt;
}

/** Inizio della finestra dei messaggi da considerare: mai prima dell'attivazione della risposta automatica. */
export function autoreplySince(nowMs: number, autoreplyFrom: string | null): string {
  const lookback = nowMs - AUTOREPLY_LOOKBACK_MS;
  const from = autoreplyFrom ? new Date(autoreplyFrom).getTime() : Number.NaN;
  return new Date(Number.isFinite(from) ? Math.max(lookback, from) : lookback).toISOString();
}

/** L'avviso spazio si controlla una volta l'ora, al primo giro dell'ora. */
export function storageCheckDue(now: Date): boolean {
  return now.getUTCMinutes() < 10;
}
