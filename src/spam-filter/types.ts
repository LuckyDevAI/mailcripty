export interface Email {
  id: string;
  from: string;
  subject: string;
  body: string;
  headers: Record<string, string>;
  receivedAt: Date;
  isSpam?: boolean;
  spamScore?: number;
}

export interface SpamRule {
  id: string;
  pattern: string; // espressione regolare
  field: "subject" | "body" | "from" | "headers" | "any";
  weight: number; // positivo = indizio spam, negativo = indizio non spam
  description: string;
  lastUpdated: string;
}

export interface WordFrequency {
  [word: string]: number;
}

export interface BayesianModel {
  spamWords: WordFrequency;
  hamWords: WordFrequency;
  totalSpam: number;
  totalHam: number;
}

export interface FilterStats {
  totalProcessed: number;
  totalSpam: number;
  totalHam: number;
  lastRuleUpdate: string | null;
}

export interface SpamFilterConfig {
  threshold: number; // punteggio oltre il quale è spam (predefinito 5.0)
  autoUpdateInterval: number; // ms tra un aggiornamento regole e l'altro
  enableBayesian: boolean;
  enableRemoteRules: boolean;
}
