import type { LocaleLoader } from "@/lib/i18n/locale-store";

/** Asia meridionale: ogni lingua è scaricata solo quando viene scelta. */
export const ASIA_SOUTH: Record<string, LocaleLoader> = {
  "ur": () => import("./asia-south/ur"),
  "pa": () => import("./asia-south/pa"),
  "mr": () => import("./asia-south/mr"),
  "te": () => import("./asia-south/te"),
  "ta": () => import("./asia-south/ta"),
  "gu": () => import("./asia-south/gu"),
  "kn": () => import("./asia-south/kn"),
  "ml": () => import("./asia-south/ml"),
  "or": () => import("./asia-south/or"),
  "bho": () => import("./asia-south/bho"),
  "mai": () => import("./asia-south/mai"),
};
