/**
 * Catalogo unico delle 20 lingue principali dell'interfaccia.
 * Le lingue ritirate sono conservate in archive/lingue-70.
 * Modulo senza dizionari: può essere importato ovunque senza peso.
 */
export type LanguageGroup = "europe" | "asia" | "mideast";

type Entry = {
  code: string;
  label: string;
  /** Codice paese ISO 3166 per la bandiera. */
  country: string;
  group: LanguageGroup;
  /** Codice lingua EUR-Lex: presente solo per le lingue ufficiali UE. */
  eurLex?: string;
  rtl?: true;
};

export const LANGUAGE_CATALOG = [
  { code: "en", label: "English", country: "gb", group: "europe", eurLex: "EN" },
  { code: "it", label: "Italiano", country: "it", group: "europe", eurLex: "IT" },
  { code: "fr", label: "Français", country: "fr", group: "europe", eurLex: "FR" },
  { code: "de", label: "Deutsch", country: "de", group: "europe", eurLex: "DE" },
  { code: "es", label: "Español", country: "es", group: "europe", eurLex: "ES" },
  { code: "pt", label: "Português", country: "pt", group: "europe", eurLex: "PT" },
  { code: "nl", label: "Nederlands", country: "nl", group: "europe", eurLex: "NL" },
  { code: "pl", label: "Polski", country: "pl", group: "europe", eurLex: "PL" },
  { code: "uk", label: "Українська", country: "ua", group: "europe" },
  { code: "ru", label: "Русский", country: "ru", group: "europe" },
  { code: "zh", label: "简体中文", country: "cn", group: "asia" },
  { code: "zh-TW", label: "繁體中文", country: "tw", group: "asia" },
  { code: "ja", label: "日本語", country: "jp", group: "asia" },
  { code: "ko", label: "한국어", country: "kr", group: "asia" },
  { code: "vi", label: "Tiếng Việt", country: "vn", group: "asia" },
  { code: "th", label: "ไทย", country: "th", group: "asia" },
  { code: "hi", label: "हिन्दी", country: "in", group: "asia" },
  { code: "id", label: "Bahasa Indonesia", country: "id", group: "asia" },
  { code: "ar", label: "العربية", country: "sa", group: "mideast", rtl: true },
  { code: "tr", label: "Türkçe", country: "tr", group: "mideast" },
] as const satisfies readonly Entry[];

export type LangCode = (typeof LANGUAGE_CATALOG)[number]["code"];

export const LANGUAGE_CODES = LANGUAGE_CATALOG.map((l) => l.code) as readonly LangCode[];

export const LANGUAGE_GROUPS: readonly { id: LanguageGroup; label: string }[] = [
  { id: "europe", label: "Europe" },
  { id: "asia", label: "Asia" },
  { id: "mideast", label: "Middle East" },
];

const entry = (code: string): Entry | undefined => LANGUAGE_CATALOG.find((l) => l.code === code);

/** Lingue scritte da destra a sinistra. */
export function isRtlLanguage(code: string): boolean {
  return entry(code)?.rtl === true;
}

/** Lingua EUR-Lex per il testo dell'AI Act: quella scelta se ufficiale UE, altrimenti inglese. */
export function eurLexLanguage(code: string): string {
  return entry(code)?.eurLex ?? "EN";
}

export function aiActUrl(code: string): string {
  return `https://eur-lex.europa.eu/legal-content/${eurLexLanguage(code)}/TXT/?uri=CELEX:02024R1689-20260727`;
}

/** Bandiera emoji derivata dal codice paese. */
export function languageFlag(code: string): string {
  const country = entry(code)?.country;
  if (!country) return "";
  return [...country.toUpperCase()].map((c) => String.fromCodePoint(0x1f1a5 + c.charCodeAt(0))).join("");
}

/** Codici del browser che non coincidono con quelli del catalogo. */
const ALIASES: Record<string, LangCode> = { "zh-hk": "zh-TW", "zh-mo": "zh-TW", "zh-hant": "zh-TW" };

/** Lingua del catalogo corrispondente a un codice del browser, o null. */
export function matchLanguage(tag: string): LangCode | null {
  const lower = tag.toLowerCase();
  const exact = LANGUAGE_CODES.find((code) => code.toLowerCase() === lower);
  if (exact) return exact;
  const alias = Object.entries(ALIASES).find(([prefix]) => lower === prefix || lower.startsWith(`${prefix}-`));
  if (alias) return alias[1];
  return LANGUAGE_CODES.find((code) => code === lower.split("-")[0]) ?? null;
}
