import type { LocaleLoader } from "@/lib/i18n/locale-store";

/** Africa: ogni lingua è scaricata solo quando viene scelta. */
export const AFRICA: Record<string, LocaleLoader> = {
  "sw": () => import("./africa/sw"),
  "ha": () => import("./africa/ha"),
  "yo": () => import("./africa/yo"),
  "am": () => import("./africa/am"),
  "pcm": () => import("./africa/pcm"),
};
