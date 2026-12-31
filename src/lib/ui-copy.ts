import type { CalendarCopy } from "@/lib/i18n-calendar";
import type { DataRegionCopy, InteropCopy, SpamAiCopy } from "@/lib/i18n-sections";
import type { LocaleBundle } from "@/lib/i18n/locale-store";

/** Testi di calendario, guida e sezioni per le lingue diverse da italiano e inglese. */
export type UiCopy = {
  calendar: CalendarCopy;
  interop: InteropCopy;
  spamAi: SpamAiCopy;
  region: DataRegionCopy;
  /** Presente solo dove la guida non è già nel file della lingua. */
  tutorial?: LocaleBundle["tutorial"];
};

const loaders = import.meta.glob<UiCopy>("./i18n/ui/*.json", { import: "default" });
const copies: Record<string, UiCopy> = {};
const pending: Record<string, Promise<void>> = {};

export function getUiCopy(lang: string): UiCopy | undefined {
  return copies[lang];
}

/** Scarica i testi della lingua; se il download fallisce resta l'inglese. */
export function ensureUiCopy(lang: string): Promise<void> {
  const loader = loaders[`./i18n/ui/${lang}.json`];
  if (!loader || copies[lang]) return Promise.resolve();
  return (pending[lang] ??= loader()
    .then((value) => { copies[lang] = value; })
    .catch(() => { delete pending[lang]; }));
}
