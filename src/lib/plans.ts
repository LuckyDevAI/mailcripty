import {
  PLAN_LIMITS,
  type PlanLimitTier,
} from "./plan-limits";

export type PlanTier = PlanLimitTier;

export type PlanDef = {
  tier: PlanTier;
  name: string;
  tagline: string;
  quotaBytes: number;
  quotaLabel: string;
  priceLabel: string;
  priceEurYear: number;
  priceId: string;
  aliases: number;
  features: string[];
  highlight?: boolean;
};

export const PLANS: Record<PlanTier, PlanDef> = {
  free: {
    tier: "free",
    name: "Free",
    tagline: "30 giorni di prova, poi Top o Pro (salvo disdetta)",
    quotaBytes: PLAN_LIMITS.free.storageBytes,
    quotaLabel: "10 GB",
    priceLabel: "0 €",
    priceEurYear: 0,
    priceId: "mailcripty_top_trial",
    aliases: PLAN_LIMITS.free.aliases,
    features: [
      "10 GB di spazio cifrato",
      "Crittografia E2EE AES-256-GCM",
      "Allegati fino a 25 MB per messaggio",
      "Inbox real-time",
    ],
  },
  top: {
    tier: "top",
    name: "Top",
    tagline: "Consigliato per un uso personale quotidiano",
    quotaBytes: PLAN_LIMITS.top.storageBytes,
    quotaLabel: "15 GB",
    priceLabel: "19,90 €/anno",
    priceEurYear: 19.90,
    priceId: "mailcripty_top_yearly",
    aliases: PLAN_LIMITS.top.aliases,
    features: [
      "15 GB di spazio cifrato",
      "Tutto il piano Free",
      "Allegati fino a 25 MB per messaggio",
      "Supporto email prioritario",
    ],
    highlight: true,
  },
  pro: {
    tier: "pro",
    name: "Pro",
    tagline: "Consigliato per professionisti e aziende",
    quotaBytes: PLAN_LIMITS.pro.storageBytes,
    quotaLabel: "40 GB",
    priceLabel: "39,70 €/anno",
    priceEurYear: 39.70,
    priceId: "mailcripty_pro_yearly",
    aliases: PLAN_LIMITS.pro.aliases,
    features: [
      "40 GB di spazio cifrato",
      "Tutto il piano Top",
      "Fino a 100 MB tra utenti MailCripty e con link protetti",
      "Supporto dedicato",
    ],
  },
};

export const PLAN_LIST: PlanDef[] = [PLANS.free, PLANS.top, PLANS.pro];

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
