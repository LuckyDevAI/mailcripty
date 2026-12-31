import type { LocaleLoader } from "@/lib/i18n/locale-store";

/** Lingue pianificate: ogni lingua è scaricata solo quando viene scelta. */
export const CONSTRUCTED: Record<string, LocaleLoader> = {
  "eo": () => import("./constructed/eo"),
  "tlh": () => import("./constructed/tlh"),
};
