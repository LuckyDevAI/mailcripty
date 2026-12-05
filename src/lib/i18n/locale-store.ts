import type { ProText } from "@/lib/i18n-professionals";

/** Tutti i testi di una lingua caricata su richiesta. */
export type LocaleBundle = {
  core: Record<string, string>;
  edition: Record<string, string>;
  mailView: Record<string, string>;
  pro: ProText;
  rules: Record<string, string>;
  startup: readonly string[];
  tutorial: {
    heading: string; intro: string; skip: string; later: string; prev: string; next: string; finish: string;
    pageOf: string; goTo: string; openSettings: string; footer: string; metaTitle: string; metaDesc: string;
    pages: readonly { eyebrow: string; title: string; text: string; points: readonly string[]; badge: string }[];
  };
};

export type LocaleLoader = () => Promise<{ default: LocaleBundle }>;

const loaded: Record<string, LocaleBundle> = {};

/** Testi di una lingua caricata su richiesta; undefined per le lingue integrate o non ancora caricate. */
export function getLocale(lang: string): LocaleBundle | undefined {
  return loaded[lang];
}

export function storeLocale(lang: string, bundle: LocaleBundle): void {
  loaded[lang] = bundle;
}
