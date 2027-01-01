/**
 * Le 20 lingue principali del blog.
 * L'inglese e la lingua di partenza e compare sempre per prima; solo l'arabo
 * si legge da destra a sinistra. Modulo senza dati: importabile ovunque.
 */
import type { LangCode } from "./languages";

export const BLOG_LANGUAGES = [
  { code: "en", label: "English", hreflang: "en", dir: "ltr" },
  { code: "it", label: "Italiano", hreflang: "it", dir: "ltr" },
  { code: "de", label: "Deutsch", hreflang: "de", dir: "ltr" },
  { code: "es", label: "Español", hreflang: "es", dir: "ltr" },
  { code: "fr", label: "Français", hreflang: "fr", dir: "ltr" },
  { code: "pt", label: "Português", hreflang: "pt", dir: "ltr" },
  { code: "nl", label: "Nederlands", hreflang: "nl", dir: "ltr" },
  { code: "pl", label: "Polski", hreflang: "pl", dir: "ltr" },
  { code: "ru", label: "Русский", hreflang: "ru", dir: "ltr" },
  { code: "uk", label: "Українська", hreflang: "uk", dir: "ltr" },
  { code: "tr", label: "Türkçe", hreflang: "tr", dir: "ltr" },
  { code: "ar", label: "العربية", hreflang: "ar", dir: "rtl" },
  { code: "hi", label: "हिन्दी", hreflang: "hi", dir: "ltr" },
  { code: "id", label: "Bahasa Indonesia", hreflang: "id", dir: "ltr" },
  { code: "ja", label: "日本語", hreflang: "ja", dir: "ltr" },
  { code: "ko", label: "한국어", hreflang: "ko", dir: "ltr" },
  { code: "th", label: "ไทย", hreflang: "th", dir: "ltr" },
  { code: "vi", label: "Tiếng Việt", hreflang: "vi", dir: "ltr" },
  { code: "zh-Hans", label: "简体中文", hreflang: "zh-Hans", dir: "ltr" },
  { code: "zh-Hant", label: "繁體中文", hreflang: "zh-Hant", dir: "ltr" },
] as const;

export type BlogLang = (typeof BLOG_LANGUAGES)[number]["code"];

/** The app uses legacy Chinese locale codes; article URLs use BCP 47 scripts. */
export function toBlogLang(code: string): BlogLang {
  if (code === "zh") return "zh-Hans";
  if (code === "zh-TW") return "zh-Hant";
  return blogLanguage(code)?.code ?? "en";
}

export function toSiteLang(code: BlogLang): LangCode {
  if (code === "zh-Hans") return "zh";
  if (code === "zh-Hant") return "zh-TW";
  return code;
}

export const BLOG_LANG_CODES: BlogLang[] = BLOG_LANGUAGES.map((l) => l.code);

/** Posizione nella lista: Inglese = 0, poi le altre nell'ordine memorizzato. */
export function blogLangOrder(code: string): number {
  const index = BLOG_LANG_CODES.indexOf(code as BlogLang);
  return index === -1 ? BLOG_LANG_CODES.length : index;
}

export function blogLanguage(code: string) {
  return BLOG_LANGUAGES.find((l) => l.code === code);
}

export function blogLangDir(code: string): "ltr" | "rtl" {
  return blogLanguage(code)?.dir ?? "ltr";
}
