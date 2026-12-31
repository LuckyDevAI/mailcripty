import type { LocaleLoader } from "@/lib/i18n/locale-store";

/** Sud-est asiatico e Pacifico: ogni lingua è scaricata solo quando viene scelta. */
export const SEA_PACIFIC: Record<string, LocaleLoader> = {
  "id": () => import("./sea-pacific/id"),
  "jv": () => import("./sea-pacific/jv"),
  "su": () => import("./sea-pacific/su"),
  "fil": () => import("./sea-pacific/fil"),
};
