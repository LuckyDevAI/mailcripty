import type { PlanTier } from "./plans";

export const IOS_OFFER: Record<Exclude<PlanTier, "free">, { price: string; trialDays: number; renewMonths: number }> = {
  pro: { price: "39,70 €", trialDays: 30, renewMonths: 12 },
  top: { price: "19,90 €", trialDays: 30, renewMonths: 12 },
};

export function iosOfferText(plan: Exclude<PlanTier, "free">): string {
  const offer = IOS_OFFER[plan];
  return `Inizia il tuo abbonamento con ${offer.trialDays} giorni di prova gratuita, poi ${offer.price} all'anno, salvo disdetta.`;
}
