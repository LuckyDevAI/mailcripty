import type { LocaleLoader } from "@/lib/i18n/locale-store";

/** Europa centrale: ogni lingua è scaricata solo quando viene scelta. */
export const EU_CENTRAL: Record<string, LocaleLoader> = {
  "nl": () => import("./eu-central/nl"),
  "pl": () => import("./eu-central/pl"),
  "cs": () => import("./eu-central/cs"),
  "sk": () => import("./eu-central/sk"),
  "hu": () => import("./eu-central/hu"),
};
