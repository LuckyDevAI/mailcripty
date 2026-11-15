import type { SiteEdition } from "@/lib/site-edition";

export const EDITION_PREFERENCE_KEY = "mailcripty.edition";
export const LANGUAGE_CODES = ["en", "zh", "hi", "es", "fr", "en-US", "bn", "pt", "ru", "de", "it"] as const;
export type PreferredLanguage = typeof LANGUAGE_CODES[number];

export function parseEditionPreference(value: string | null): SiteEdition | null {
  return value === "european" || value === "international" ? value : null;
}

export function firstRunVisibility({ pathname, signedIn, accountReady, authenticatedPage }: {
  pathname: string;
  signedIn: boolean;
  accountReady: boolean;
  authenticatedPage: boolean;
}) {
  return {
    cookies: accountReady && !signedIn && (pathname === "/" || pathname === "/home"),
    edition: accountReady && signedIn && authenticatedPage,
  };
}

export function preferredLanguage(saved: string | null, languages: readonly string[]): PreferredLanguage {
  const stored = LANGUAGE_CODES.find((code) => code === saved);
  if (stored) return stored;
  for (const language of languages) {
    const exact = LANGUAGE_CODES.find((code) => code.toLowerCase() === language.toLowerCase());
    if (exact) return exact;
    const base = LANGUAGE_CODES.find((code) => code === language.split("-")[0]?.toLowerCase());
    if (base) return base;
  }
  return "en";
}