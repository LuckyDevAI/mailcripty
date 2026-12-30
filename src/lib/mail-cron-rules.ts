// Regole di tempo del job della posta: il job non gira ogni minuto e la notte è in pausa,
// quindi i controlli devono coprire l'intervallo fino al giro successivo.

const MINUTE_MS = 60_000;

/** Avvisi predefiniti per gli eventi creati a mano o da un'email. */
export const DEFAULT_CALENDAR_REMINDER_MINUTES = [3 * 24 * 60, 24 * 60, 3 * 60] as const;

/** La ricerca copre il promemoria dei tre giorni e la pausa notturna. */
export const CALENDAR_REMINDER_HORIZON_DAYS = 4;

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

export type CalendarReminderRow = {
  reminder_minutes: number | null;
  reminder_sent_at: string | null;
  reminder_offsets_minutes: number[] | null;
  reminder_sent_offsets_minutes: number[] | null;
};

/** Ordina, limita e deduplica gli anticipi dei promemoria. */
export function normalizeCalendarReminderOffsets(offsets: number[]): number[] {
  return [...new Set(offsets.filter((minutes) => (
    Number.isInteger(minutes) && minutes >= 0 && minutes <= 365 * 24 * 60
  )))].sort((a, b) => b - a).slice(0, 10);
}

/** Tutti gli avvisi di un evento, compreso il formato singolo degli eventi precedenti. */
export function eventReminderOffsets(
  event: Pick<CalendarReminderRow, "reminder_minutes" | "reminder_offsets_minutes">,
): number[] {
  if (event.reminder_offsets_minutes && event.reminder_offsets_minutes.length > 0) {
    return normalizeCalendarReminderOffsets(event.reminder_offsets_minutes);
  }
  return event.reminder_minutes === null ? [] : normalizeCalendarReminderOffsets([event.reminder_minutes]);
}

/** Avvisi non ancora inviati: ogni anticipo multiplo ha il proprio stato. */
export function pendingEventReminderOffsets(event: CalendarReminderRow): number[] {
  if (event.reminder_offsets_minutes && event.reminder_offsets_minutes.length > 0) {
    const sent = new Set(event.reminder_sent_offsets_minutes ?? []);
    return eventReminderOffsets(event).filter((minutes) => !sent.has(minutes));
  }
  return event.reminder_minutes !== null && !event.reminder_sent_at
    ? normalizeCalendarReminderOffsets([event.reminder_minutes])
    : [];
}

/**
 * Quale avviso inviare in questo giro. Se più avvisi sono già scaduti (evento creato a ridosso,
 * pausa notturna) parte solo il più vicino all'evento; gli altri si segnano come superati,
 * così chi crea un evento per domani non riceve insieme l'avviso dei tre giorni e quello del giorno prima.
 */
export function eventReminderToSend(
  pendingOffsets: number[],
  startsAt: string,
  nowMs: number,
  lookaheadMinutes: number,
): { send: number | null; settle: number[] } {
  const due = pendingOffsets.filter((minutes) => reminderDue(startsAt, minutes, nowMs, lookaheadMinutes));
  if (due.length === 0) return { send: null, settle: [] };
  return { send: Math.min(...due), settle: due };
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

/** Perché un messaggio programmato non parte: chi l'ha scritto deve sempre saperlo. */
export type ScheduledHoldReason = "account_suspended" | "recipient_unavailable" | "external_paused" | "sender_not_owned";

/**
 * Decide se un messaggio programmato arrivato a scadenza deve restare in attesa.
 * Null: può partire. L'account di chi scrive viene prima di ogni altro motivo.
 */
export function scheduledHoldReason(input: {
  authorBlocked: boolean;
  recipientBlocked: boolean;
  external: boolean;
  externalPaused: boolean;
}): Exclude<ScheduledHoldReason, "sender_not_owned"> | null {
  if (input.authorBlocked) return "account_suspended";
  if (input.recipientBlocked) return "recipient_unavailable";
  if (input.external && input.externalPaused) return "external_paused";
  return null;
}

/** L'autore si avvisa una sola volta per motivo, non a ogni giro del job. */
export function holdNeedsNotice(stored: string | null | undefined, reason: ScheduledHoldReason): boolean {
  return stored !== reason;
}

/** Testi mostrati all'autore (elenco dei messaggi ed email di avviso). */
export const SCHEDULED_HOLD_TEXT: Record<
  ScheduledHoldReason,
  { label: string; it: string; nextIt: string; en: string; nextEn: string }
> = {
  account_suspended: {
    label: "In sospeso: account sospeso",
    it: "il tuo account è sospeso o la posta è temporaneamente bloccata.",
    nextIt: "Il messaggio resta in attesa e partirà da solo quando il blocco sarà rimosso.",
    en: "your account is suspended or its mail is temporarily frozen.",
    nextEn: "The message stays queued and will be sent automatically once the restriction is lifted.",
  },
  recipient_unavailable: {
    label: "In sospeso: destinatario non disponibile",
    it: "la casella del destinatario non è al momento disponibile.",
    nextIt: "Il messaggio resta in attesa e partirà da solo quando la casella tornerà disponibile. Puoi anche eliminarlo dalla cartella «Programmati».",
    en: "the recipient's mailbox is currently unavailable.",
    nextEn: "The message stays queued and will be sent automatically when the mailbox is available again. You can also delete it from the Scheduled folder.",
  },
  external_paused: {
    label: "In sospeso: invio esterno in pausa",
    it: "l'invio verso indirizzi esterni è in pausa per il tuo account.",
    nextIt: "Il messaggio resta in attesa e partirà da solo quando l'invio esterno sarà riattivato.",
    en: "sending to external addresses is paused for your account.",
    nextEn: "The message stays queued and will be sent automatically once external sending is re-enabled.",
  },
  sender_not_owned: {
    label: "Non inviata: mittente non più tuo",
    it: "l'indirizzo mittente scelto non appartiene più al tuo account.",
    nextIt: "Il messaggio non partirà: riscrivilo scegliendo un mittente attivo.",
    en: "the chosen sender address no longer belongs to your account.",
    nextEn: "The message will not be sent: please write it again with an active sender address.",
  },
};

export function scheduledHoldLabel(reason: string | null | undefined): string | null {
  return reason && reason in SCHEDULED_HOLD_TEXT ? SCHEDULED_HOLD_TEXT[reason as ScheduledHoldReason].label : null;
}
