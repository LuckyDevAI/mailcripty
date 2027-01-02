// Regole della prova gratuita: unica fonte per testi, promemoria e test.
export const TRIAL_DAYS = 30;
export const TRIAL_REMINDER_DAY = 20;
export const TRIAL_QUOTA_LABEL = "10 GB";
export const TRIAL_PRICE_ID = "mailcripty_top_trial";

const DAY = 24 * 60 * 60 * 1000;

/** Il promemoria va inviato quando mancano (TRIAL_DAYS - TRIAL_REMINDER_DAY) giorni o meno alla fine. */
export function shouldSendTrialReminder(trialEnd: Date, now: Date): boolean {
  const left = trialEnd.getTime() - now.getTime();
  return left > 0 && left <= (TRIAL_DAYS - TRIAL_REMINDER_DAY) * DAY;
}
