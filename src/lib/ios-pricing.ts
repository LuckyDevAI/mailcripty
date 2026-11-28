// Offerta abbonamenti Apple (App Store Connect, gruppo "MailCripty Subscriptions").
// Durata base 6 mesi; offerta introduttiva: 30 giorni gratis, poi 1 anno al prezzo indicato.
export const IOS_OFFER = {
  pro: { price: "9,99 €", trialDays: 30, introMonths: 12, renewMonths: 6 },
  top: { price: "39,99 €", trialDays: 30, introMonths: 12, renewMonths: 6 },
} as const;

export function iosOfferText(plan: keyof typeof IOS_OFFER): string {
  const o = IOS_OFFER[plan];
  return `Inizia il tuo abbonamento con ${o.trialDays} giorni gratis, poi ${o.price} per il 1° anno (solo la prima volta), poi ${o.price} ogni ${o.renewMonths} mesi, salvo disdetta.`;
}
