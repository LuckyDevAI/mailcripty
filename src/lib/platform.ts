// Rilevamento delle app: i pagamenti avvengono solo nel browser su mailcripty.com.
type W = Window & {
  Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
  mailcriptyDesktop?: { isDesktop?: boolean; openInBrowser?: (url: string) => void };
};

export const PLANS_WEB_URL = "https://mailcripty.com/piani";

export function isMobileApp(): boolean {
  if (typeof window === "undefined") return false;
  return !!(window as W).Capacitor?.isNativePlatform?.();
}

export function isDesktopApp(): boolean {
  if (typeof window === "undefined") return false;
  return !!(window as W).mailcriptyDesktop?.isDesktop;
}

/** Apre la pagina piani nel browser predefinito (solo app desktop). */
export function openPlansInBrowser() {
  const d = (window as W).mailcriptyDesktop;
  if (d?.openInBrowser) d.openInBrowser(PLANS_WEB_URL);
  else window.open(`${PLANS_WEB_URL}?external=1`, "_blank", "noopener");
}

/** App iPhone/iPad: gli abbonamenti passano solo da Apple (In-App Purchase). */
export function isIOSApp(): boolean {
  if (typeof window === "undefined") return false;
  return isMobileApp() && (window as W).Capacitor?.getPlatform?.() === "ios";
}
