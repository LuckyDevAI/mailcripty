import type { LocaleLoader } from "@/lib/i18n/locale-store";

/** Europa del Nord: ogni lingua è scaricata solo quando viene scelta. */
export const EU_NORTH: Record<string, LocaleLoader> = {
  "da": () => import("./eu-north/da"),
  "sv": () => import("./eu-north/sv"),
  "fi": () => import("./eu-north/fi"),
  "et": () => import("./eu-north/et"),
  "lv": () => import("./eu-north/lv"),
  "lt": () => import("./eu-north/lt"),
  "nb": () => import("./eu-north/nb"),
  "is": () => import("./eu-north/is"),
};
