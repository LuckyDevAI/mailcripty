// Offerta abbonamenti Apple (App Store Connect, gruppo "MailCripty Subscriptions").
// Durata annuale; offerta introduttiva: 30 giorni di prova gratuita.
export const IOS_OFFER = {
  pro: { price: "19,99 €", trialDays: 30, renewMonths: 12 },
  top: { price: "39,99 €", trialDays: 30, renewMonths: 12 },
} as const;

export function iosOfferText(plan: keyof typeof IOS_OFFER): string {
  const o = IOS_OFFER[plan];
  return `Inizia il tuo abbonamento con ${o.trialDays} giorni di prova gratuita, poi ${o.price} all'anno, salvo disdetta.`;
}
