import { getLocale, storeLocale, type LocaleLoader } from "@/lib/i18n/locale-store";
import { EU_NORTH } from "@/lib/i18n/eu-north";
import { EU_CENTRAL } from "@/lib/i18n/eu-central";
import { EU_SOUTH } from "@/lib/i18n/eu-south";
import { EU_EAST } from "@/lib/i18n/eu-east";
import { ASIA_EAST } from "@/lib/i18n/asia-east";
import { ASIA_SOUTH } from "@/lib/i18n/asia-south";
import { SEA_PACIFIC } from "@/lib/i18n/sea-pacific";
import { MID_EAST } from "@/lib/i18n/mid-east";
import { AFRICA } from "@/lib/i18n/africa";
import { AMERICAS } from "@/lib/i18n/americas";
import { CONSTRUCTED } from "@/lib/i18n/constructed";
import { ensureSupportCopy } from "@/lib/support-copy";

/** Lingue caricate su richiesta, raggruppate per area: ogni lingua è un file scaricato solo quando viene scelta. */
export const LOCALE_LOADERS: Record<string, LocaleLoader> = {
  ...EU_NORTH, ...EU_CENTRAL, ...EU_SOUTH, ...EU_EAST,
  ...ASIA_EAST, ...ASIA_SOUTH, ...SEA_PACIFIC, ...MID_EAST, ...AFRICA, ...AMERICAS, ...CONSTRUCTED,
};

const pending: Record<string, Promise<void>> = {};

/** Scarica i testi della lingua se non sono integrati; se il download fallisce resta l'inglese. */
export function ensureLocale(lang: string): Promise<void> {
  const loader = LOCALE_LOADERS[lang];
  const core = !loader || getLocale(lang) ? Promise.resolve() : (pending[lang] ??= loader()
    .then((mod) => storeLocale(lang, mod.default))
    .catch(() => { delete pending[lang]; }));
  return Promise.all([core, ensureSupportCopy(lang)]).then(() => {});
}
