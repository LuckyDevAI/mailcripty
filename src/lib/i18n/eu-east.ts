import type { LocaleLoader } from "@/lib/i18n/locale-store";

/** Europa orientale: ogni lingua è scaricata solo quando viene scelta. */
export const EU_EAST: Record<string, LocaleLoader> = {
  "ro": () => import("./eu-east/ro"),
  "bg": () => import("./eu-east/bg"),
  "uk": () => import("./eu-east/uk"),
};
