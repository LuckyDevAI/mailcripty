import type { LocaleLoader } from "@/lib/i18n/locale-store";

/** Medio Oriente: ogni lingua è scaricata solo quando viene scelta. */
export const MID_EAST: Record<string, LocaleLoader> = {
  "ar": () => import("./mid-east/ar"),
  "tr": () => import("./mid-east/tr"),
};
