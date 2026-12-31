import type { LocaleLoader } from "@/lib/i18n/locale-store";

/** Americhe: ogni lingua è scaricata solo quando viene scelta. */
export const AMERICAS: Record<string, LocaleLoader> = {
  "pt-BR": () => import("./americas/pt-BR"),
  "es-419": () => import("./americas/es-419"),
};
