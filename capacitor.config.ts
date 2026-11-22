import type { CapacitorConfig } from "@capacitor/cli";

/**
 * App Android (Google Play). L'app carica il sito pubblicato: la posta usa
 * funzioni server, quindi un bundle statico offline non basterebbe.
 * `mobile/www` contiene solo la pagina di riserva mostrata senza rete.
 */
const config: CapacitorConfig = {
  appId: "com.mailcripty.app",
  appName: "MailCripty",
  webDir: "mobile/www",
  server: {
    url: "https://mailcripty.com",
    androidScheme: "https",
    errorPath: "offline.html",
    allowNavigation: ["mailcripty.com", "*.mailcripty.com"],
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
