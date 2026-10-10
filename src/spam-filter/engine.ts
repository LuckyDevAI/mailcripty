import type { Email, SpamRule, BayesianModel, WordFrequency } from "./types";

const T = "2026-10-04T00:00:00.000Z";

export const DEFAULT_RULES: SpamRule[] = [
  { id: "r1", pattern: "\\b(viagra|cialis|pharmacy)\\b", field: "body", weight: 3.0, description: "Parole farmaceutiche", lastUpdated: T },
  { id: "r2", pattern: "\\b(free money|earn \\$\\d+|work from home|guadagna da casa|soldi facili)\\b", field: "body", weight: 2.5, description: "Guadagni facili", lastUpdated: T },
  { id: "r3", pattern: "\\b(urgent|act now|limited time|click here|urgente|clicca qui|offerta limitata)\\b", field: "subject", weight: 2.0, description: "Urgenza nell'oggetto", lastUpdated: T },
  { id: "r4", pattern: "[A-Z]{5,}", field: "subject", weight: 1.5, description: "Troppe maiuscole nell'oggetto", lastUpdated: T },
  { id: "r5", pattern: "(https?://\\S*\\.(xyz|top|click|buzz)\\b)", field: "body", weight: 2.0, description: "Link con domini sospetti", lastUpdated: T },
  { id: "r6", pattern: "X-Mailer: (?:bulk|mass)", field: "headers", weight: 4.0, description: "Invio di massa", lastUpdated: T },
];

/**
 * Database di parole chiave v1.0.4: pesi 0-1 sommati e normalizzati, soglia 0.75.
 * Il server può pubblicare versioni nuove; il browser lo tiene in cache locale.
 */
export const KEYWORD_DB = {
  version: "1.0.4",
  threshold: 0.75,
  rules: [
    { keyword: "gratis", weight: 0.4 },
    { keyword: "vinci", weight: 0.5 },
    { keyword: "clicca qui", weight: 0.6 },
    { keyword: "urgenza", weight: 0.3 },
    { keyword: "offerta esclusiva", weight: 0.8 },
    { keyword: "bitcoin", weight: 0.4 },
  ],
} as const;

/** Punteggio 0-1 del database parole chiave su un testo qualsiasi. */
export function scoreKeywordDb(text: string): number {
  const lower = text.toLowerCase();
  let w = 0;
  for (const r of KEYWORD_DB.rules) if (lower.includes(r.keyword)) w += r.weight;
  return Math.min(1, w);
}

/** true se il testo supera la soglia del database parole chiave. */
export function checkIsSpam(text: string): boolean {
  return scoreKeywordDb(text) >= KEYWORD_DB.threshold;
}

// Le parole chiave entrano nel motore come regole normali (peso ricalibrato sulla scala 0-10).
export const KEYWORD_RULES: SpamRule[] = KEYWORD_DB.rules.map((r, i) => ({
  id: `kw-${i}`,
  pattern: r.keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  field: "any" as const,
  weight: r.weight * 2.5,
  description: `Parola chiave sospetta (db ${KEYWORD_DB.version})`,
  lastUpdated: T,
}));

const MAX_WORDS = 5000; // limite del vocabolario per non far crescere il modello all'infinito
const regexCache = new Map<string, RegExp | null>();

function compile(pattern: string): RegExp | null {
  if (regexCache.has(pattern)) return regexCache.get(pattern)!;
  let re: RegExp | null = null;
  try {
    re = pattern.length < 300 ? new RegExp(pattern, /\[A-Z\]/.test(pattern) ? "" : "i") : null;
  } catch {
    re = null;
  }
  regexCache.set(pattern, re);
  return re;
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && w.length < 30);
}

function fieldText(email: Email, field: SpamRule["field"]): string {
  const headers = Object.entries(email.headers).map(([k, v]) => `${k}: ${v}`).join("\n");
  switch (field) {
    case "subject": return email.subject;
    case "body": return email.body;
    case "from": return email.from;
    case "headers": return headers;
    default: return `${email.from}\n${email.subject}\n${email.body}\n${headers}`;
  }
}

export function scoreWithRules(email: Email, rules: SpamRule[]): { score: number; matched: SpamRule[] } {
  let score = 0;
  const matched: SpamRule[] = [];
  for (const rule of rules) {
    const re = compile(rule.pattern);
    if (re && re.test(fieldText(email, rule.field))) {
      score += rule.weight;
      matched.push(rule);
    }
  }
  return { score, matched };
}

export function scoreBayesian(email: Email, model: BayesianModel): number {
  if (model.totalSpam === 0 || model.totalHam === 0) return 0; // servono esempi di entrambi i tipi
  const words = tokenize(`${email.subject} ${email.body}`);
  if (words.length === 0) return 0;

  const sum = (f: WordFrequency) => Object.values(f).reduce((a, b) => a + b, 0) || 1;
  const totalS = sum(model.spamWords);
  const totalH = sum(model.hamWords);
  const vocab = new Set([...Object.keys(model.spamWords), ...Object.keys(model.hamWords)]).size || 1;

  let spamP = Math.log((model.totalSpam + 1) / (model.totalSpam + model.totalHam + 2));
  let hamP = Math.log((model.totalHam + 1) / (model.totalSpam + model.totalHam + 2));
  for (const w of words.slice(0, 100)) {
    spamP += Math.log(((model.spamWords[w] || 0) + 1) / (totalS + vocab));
    hamP += Math.log(((model.hamWords[w] || 0) + 1) / (totalH + vocab));
  }
  return Math.max(0, Math.min(10, 5 + (spamP - hamP) * 0.5));
}

function prune(f: WordFrequency): WordFrequency {
  const entries = Object.entries(f);
  if (entries.length <= MAX_WORDS) return f;
  return Object.fromEntries(entries.sort((a, b) => b[1] - a[1]).slice(0, MAX_WORDS));
}

export function updateBayesianModel(model: BayesianModel, email: Email, isSpam: boolean): BayesianModel {
  const words = new Set(tokenize(`${email.subject} ${email.body}`));
  const key = isSpam ? "spamWords" : "hamWords";
  const next: WordFrequency = { ...model[key] };
  for (const w of words) next[w] = (next[w] || 0) + 1;
  return {
    ...model,
    [key]: prune(next),
    totalSpam: model.totalSpam + (isSpam ? 1 : 0),
    totalHam: model.totalHam + (isSpam ? 0 : 1),
  };
}

export function computeSpamScore(
  email: Email,
  rules: SpamRule[],
  model: BayesianModel,
  enableBayesian: boolean,
): { score: number; ruleScore: number; bayesScore: number; matched: SpamRule[] } {
  const { score: ruleScore, matched } = scoreWithRules(email, rules);
  if (!enableBayesian || model.totalSpam === 0 || model.totalHam === 0) {
    return { score: ruleScore, ruleScore, bayesScore: 0, matched };
  }
  const bayesScore = scoreBayesian(email, model);
  return { score: ruleScore * 0.6 + bayesScore * 0.4, ruleScore, bayesScore, matched };
}
