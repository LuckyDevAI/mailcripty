export type PlanTier = "free" | "pro" | "top";

export type PlanDef = {
  tier: PlanTier;
  name: string;
  quotaBytes: number;
  quotaLabel: string;
  priceLabel: string;
  priceEurYear: number;
  priceId?: string;
  tagline: string;
  features: string[];
  highlight?: boolean;
};

const GB = 1024 ** 3;

export const PLANS: Record<PlanTier, PlanDef> = {
  free: {
    tier: "free",
    name: "Prova gratuita 30 giorni",
    quotaBytes: 512 * 1024 * 1024,
    quotaLabel: "500 MB",
    priceLabel: "0 €",
    priceEurYear: 0,
    // Prova di 30 giorni con carta: poi parte Pro salvo disdetta.
    priceId: "mailcripty_pro_trial",
    tagline: "Prova di 30 giorni, poi Pro (salvo disdetta)",
    features: [
      "500 MB di spazio cifrato",
      "Cifratura E2EE AES-256-GCM",
      "Chiavi RSA-2048 nel browser",
      "Posta in arrivo realtime",
    ],
  },
  pro: {
    tier: "pro",
    name: "Pro",
    quotaBytes: 15 * GB,
    quotaLabel: "15 GB",
    priceLabel: "19,99 €/anno",
    priceEurYear: 19.99,
    priceId: "mailcripty_pro_yearly",
    tagline: "Per un uso quotidiano personale",
    highlight: true,
    features: [
      "15 GB di spazio cifrato",
      "Tutto quello incluso in Free",
      "Allegati e archivi più grandi",
      "Supporto prioritario via email",
    ],
  },
  top: {
    tier: "top",
    name: "Top",
    quotaBytes: 40 * GB,
    quotaLabel: "40 GB",
    priceLabel: "39,99 €/anno",
    priceEurYear: 39.99,
    priceId: "mailcripty_top_yearly",
    tagline: "Per Professionisti e Aziende",
    features: [
      "40 GB di spazio cifrato",
      "Tutto quello incluso in Pro",
      "Archiviazione a lungo termine",
      "Supporto dedicato",
    ],
  },
};

export const PLAN_LIST: PlanDef[] = [PLANS.free, PLANS.pro, PLANS.top];

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[i]}`;
}
