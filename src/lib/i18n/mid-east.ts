import type { LocaleLoader } from "@/lib/i18n/locale-store";

/** Medio Oriente: ogni lingua è scaricata solo quando viene scelta. */
export const MID_EAST: Record<string, LocaleLoader> = {
  "ar": () => import("./mid-east/ar"),
  "fa": () => import("./mid-east/fa"),
  "tr": () => import("./mid-east/tr"),
  "he": () => import("./mid-east/he"),
};
