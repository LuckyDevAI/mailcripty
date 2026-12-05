import type { LocaleLoader } from "@/lib/i18n/locale-store";

/** Europa del Sud e Irlanda: ogni lingua è scaricata solo quando viene scelta. */
export const EU_SOUTH: Record<string, LocaleLoader> = {
  "el": () => import("./eu-south/el"),
  "mt": () => import("./eu-south/mt"),
  "hr": () => import("./eu-south/hr"),
  "sl": () => import("./eu-south/sl"),
  "ga": () => import("./eu-south/ga"),
  "ca": () => import("./eu-south/ca"),
  "sq": () => import("./eu-south/sq"),
  "la": () => import("./eu-south/la"),
};
