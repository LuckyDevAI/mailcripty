import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Le app mobili caricano il sito pubblicato: la posta usa funzioni server,
 * quindi un bundle statico offline non basterebbe. iOS usa mailcripty.app e
 * Android mailcripty.com; il valore predefinito locale resta Android.
 * `mobile/www` contiene solo la pagina di riserva mostrata senza rete.
 */
const appOrigin = process.env["CAPACITOR_SERVER_URL"] ?? "https://mailcripty.com";
const appHost = new URL(appOrigin).hostname;
const webDir = process.env["CAPACITOR_WEB_DIR"] ?? "mobile/www";

const config: CapacitorConfig = {
  appId: "com.mailcripty.app",
  appName: "MailCripty",
  webDir,
  server: {
    url: appOrigin,
    androidScheme: "https",
    errorPath: "offline.html",
    allowNavigation: [appHost, `*.${appHost}`],
  },
  ios: {
    contentInset: "always",
    limitsNavigationsToAppBoundDomains: false,
  },
  android: {
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: "#0b1220",
      showSpinner: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#0b1220",
      overlaysWebView: false,
    },
  },
};

export default config;
