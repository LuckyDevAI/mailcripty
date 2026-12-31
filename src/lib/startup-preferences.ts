import type { SiteEdition } from "@/lib/site-edition";
import { LANGUAGE_CODES, matchLanguage, type LangCode } from "@/lib/languages";

export const EDITION_PREFERENCE_KEY = "mailcripty.edition";
export { LANGUAGE_CODES };
export type PreferredLanguage = LangCode;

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
  // Una variante ritirata passa alla lingua base; una lingua ritirata a quella del browser.
  const stored = saved ? matchLanguage(saved) : null;
  if (stored) return stored;
  for (const language of languages) {
    const match = matchLanguage(language);
    if (match) return match;
  }
  return "en";
}
