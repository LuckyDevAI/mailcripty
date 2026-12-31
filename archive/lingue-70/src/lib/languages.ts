/**
 * Catalogo unico delle lingue dell'interfaccia: 24 lingue ufficiali UE,
 * le lingue più parlate al mondo, varianti regionali, Latino, Esperanto e Klingon.
 * Modulo senza dizionari: può essere importato ovunque senza peso.
 */
export type LanguageGroup = "europe" | "americas" | "asia" | "mideast-africa" | "constructed";

type Entry = {
  code: string;
  label: string;
  /** Codice paese ISO 3166 per la bandiera; null per le lingue senza paese. */
  country: string | null;
  group: LanguageGroup;
  /** Codice lingua EUR-Lex: presente solo per le 24 lingue ufficiali UE. */
  eurLex?: string;
  rtl?: true;
};

export const LANGUAGE_CATALOG = [
  { code: "en", label: "English", country: "gb", group: "europe", eurLex: "EN" },
  { code: "en-US", label: "English (US)", country: "us", group: "europe" },
  { code: "it", label: "Italiano", country: "it", group: "europe", eurLex: "IT" },
  { code: "fr", label: "Français", country: "fr", group: "europe", eurLex: "FR" },
  { code: "de", label: "Deutsch", country: "de", group: "europe", eurLex: "DE" },
  { code: "es", label: "Español", country: "es", group: "europe", eurLex: "ES" },
  { code: "pt", label: "Português", country: "pt", group: "europe", eurLex: "PT" },
  { code: "nl", label: "Nederlands", country: "nl", group: "europe", eurLex: "NL" },
  { code: "pl", label: "Polski", country: "pl", group: "europe", eurLex: "PL" },
  { code: "cs", label: "Čeština", country: "cz", group: "europe", eurLex: "CS" },
  { code: "sk", label: "Slovenčina", country: "sk", group: "europe", eurLex: "SK" },
  { code: "hu", label: "Magyar", country: "hu", group: "europe", eurLex: "HU" },
  { code: "ro", label: "Română", country: "ro", group: "europe", eurLex: "RO" },
  { code: "bg", label: "Български", country: "bg", group: "europe", eurLex: "BG" },
  { code: "el", label: "Ελληνικά", country: "gr", group: "europe", eurLex: "EL" },
  { code: "hr", label: "Hrvatski", country: "hr", group: "europe", eurLex: "HR" },
  { code: "sl", label: "Slovenščina", country: "si", group: "europe", eurLex: "SL" },
  { code: "da", label: "Dansk", country: "dk", group: "europe", eurLex: "DA" },
  { code: "sv", label: "Svenska", country: "se", group: "europe", eurLex: "SV" },
  { code: "fi", label: "Suomi", country: "fi", group: "europe", eurLex: "FI" },
  { code: "et", label: "Eesti", country: "ee", group: "europe", eurLex: "ET" },
  { code: "lv", label: "Latviešu", country: "lv", group: "europe", eurLex: "LV" },
  { code: "lt", label: "Lietuvių", country: "lt", group: "europe", eurLex: "LT" },
  { code: "mt", label: "Malti", country: "mt", group: "europe", eurLex: "MT" },
  { code: "ga", label: "Gaeilge", country: "ie", group: "europe", eurLex: "GA" },
  { code: "uk", label: "Українська", country: "ua", group: "europe" },
  { code: "ru", label: "Русский", country: "ru", group: "europe" },
  { code: "nb", label: "Norsk bokmål", country: "no", group: "europe" },
  { code: "is", label: "Íslenska", country: "is", group: "europe" },
  { code: "ca", label: "Català", country: "ad", group: "europe" },
  { code: "sq", label: "Shqip", country: "al", group: "europe" },
  { code: "la", label: "Latina", country: "va", group: "europe" },
  { code: "pt-BR", label: "Português (Brasil)", country: "br", group: "americas" },
  { code: "es-419", label: "Español (Latinoamérica)", country: "mx", group: "americas" },
  { code: "zh", label: "中文", country: "cn", group: "asia" },
  { code: "zh-TW", label: "繁體中文", country: "tw", group: "asia" },
  { code: "zh-HK", label: "繁體中文（香港）", country: "hk", group: "asia" },
  { code: "ja", label: "日本語", country: "jp", group: "asia" },
  { code: "ko", label: "한국어", country: "kr", group: "asia" },
  { code: "vi", label: "Tiếng Việt", country: "vn", group: "asia" },
  { code: "th", label: "ไทย", country: "th", group: "asia" },
  { code: "my", label: "မြန်မာ", country: "mm", group: "asia" },
  { code: "hi", label: "हिन्दी", country: "in", group: "asia" },
  { code: "bn", label: "বাংলা", country: "bd", group: "asia" },
  { code: "ur", label: "اردو", country: "pk", group: "asia", rtl: true },
  { code: "pa", label: "ਪੰਜਾਬੀ", country: "in", group: "asia" },
  { code: "mr", label: "मराठी", country: "in", group: "asia" },
  { code: "te", label: "తెలుగు", country: "in", group: "asia" },
  { code: "ta", label: "தமிழ்", country: "in", group: "asia" },
  { code: "gu", label: "ગુજરાતી", country: "in", group: "asia" },
  { code: "kn", label: "ಕನ್ನಡ", country: "in", group: "asia" },
  { code: "ml", label: "മലയാളം", country: "in", group: "asia" },
  { code: "or", label: "ଓଡ଼ିଆ", country: "in", group: "asia" },
  { code: "bho", label: "भोजपुरी", country: "in", group: "asia" },
  { code: "mai", label: "मैथिली", country: "in", group: "asia" },
  { code: "id", label: "Bahasa Indonesia", country: "id", group: "asia" },
  { code: "jv", label: "Basa Jawa", country: "id", group: "asia" },
  { code: "su", label: "Basa Sunda", country: "id", group: "asia" },
  { code: "fil", label: "Filipino", country: "ph", group: "asia" },
  { code: "ar", label: "العربية", country: "sa", group: "mideast-africa", rtl: true },
  { code: "fa", label: "فارسی", country: "ir", group: "mideast-africa", rtl: true },
  { code: "he", label: "עברית", country: "il", group: "mideast-africa", rtl: true },
  { code: "tr", label: "Türkçe", country: "tr", group: "mideast-africa" },
  { code: "sw", label: "Kiswahili", country: "tz", group: "mideast-africa" },
  { code: "ha", label: "Hausa", country: "ng", group: "mideast-africa" },
  { code: "yo", label: "Yorùbá", country: "ng", group: "mideast-africa" },
  { code: "am", label: "አማርኛ", country: "et", group: "mideast-africa" },
  { code: "pcm", label: "Naijá (Pidgin)", country: "ng", group: "mideast-africa" },
  { code: "eo", label: "Esperanto", country: null, group: "constructed" },
  { code: "tlh", label: "tlhIngan Hol (Klingon)", country: null, group: "constructed" },
] as const satisfies readonly Entry[];

export type LangCode = (typeof LANGUAGE_CATALOG)[number]["code"];

export const LANGUAGE_CODES = LANGUAGE_CATALOG.map((l) => l.code) as readonly LangCode[];

export const LANGUAGE_GROUPS: readonly { id: LanguageGroup; label: string }[] = [
  { id: "europe", label: "Europe" },
  { id: "americas", label: "Americas" },
  { id: "asia", label: "Asia" },
  { id: "mideast-africa", label: "Middle East & Africa" },
  { id: "constructed", label: "Esperanto & Klingon" },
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

/** Bandiera emoji derivata dal codice paese (stella per l'Esperanto, spade per il Klingon). */
export function languageFlag(code: string): string {
  const country = entry(code)?.country;
  if (!country) return code === "eo" ? "⭐" : "⚔️";
  return [...country.toUpperCase()].map((c) => String.fromCodePoint(0x1f1a5 + c.charCodeAt(0))).join("");
}

/** Codici del browser che non coincidono con quelli del catalogo. */
const ALIASES: Record<string, LangCode> = {
  tl: "fil", no: "nb", nn: "nb", iw: "he", "zh-mo": "zh-HK", "zh-hant": "zh-TW",
  ...Object.fromEntries(["mx", "ar", "co", "cl", "pe", "ve", "ec", "gt", "cu", "bo", "do", "hn", "py", "sv", "ni", "cr", "pa", "uy", "us"].map((c) => [`es-${c}`, "es-419" as const])),
};

/** Lingua del catalogo corrispondente a un codice del browser, o null. */
export function matchLanguage(tag: string): LangCode | null {
  const lower = tag.toLowerCase();
  const exact = LANGUAGE_CODES.find((code) => code.toLowerCase() === lower);
  if (exact) return exact;
  const alias = Object.entries(ALIASES).find(([prefix]) => lower === prefix || lower.startsWith(`${prefix}-`));
  if (alias) return alias[1];
  return LANGUAGE_CODES.find((code) => code === lower.split("-")[0]) ?? null;
}
