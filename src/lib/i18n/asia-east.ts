import type { LocaleLoader } from "@/lib/i18n/locale-store";

/** Asia orientale: ogni lingua è scaricata solo quando viene scelta. */
export const ASIA_EAST: Record<string, LocaleLoader> = {
  "zh-TW": () => import("./asia-east/zh-TW"),
  "zh-HK": () => import("./asia-east/zh-HK"),
  "ja": () => import("./asia-east/ja"),
  "ko": () => import("./asia-east/ko"),
  "vi": () => import("./asia-east/vi"),
  "th": () => import("./asia-east/th"),
  "my": () => import("./asia-east/my"),
};
