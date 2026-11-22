// Abbonamenti In-App Purchase Apple (solo app iOS). Il plugin nativo si carica
// dinamicamente, quindi web, desktop e Android non lo importano mai.
import { isIOSApp } from "@/lib/platform";

/** Prodotti nel gruppo "MailCripty Subscriptions" di App Store Connect. */
export const IOS_PRODUCTS = {
  pro: "com.mailcripty.app.pro",
  top: "com.mailcripty.app.top",
} as const;
export type IosPlan = keyof typeof IOS_PRODUCTS;

async function plugin() {
  if (!isIOSApp()) throw new Error("Acquisti Apple disponibili solo nell'app iOS");
  const { NativePurchases, PURCHASE_TYPE } = await import("@capgo/native-purchases");
  return { NativePurchases, PURCHASE_TYPE };
}

export async function loadIosProducts() {
  const { NativePurchases, PURCHASE_TYPE } = await plugin();
  const { products } = await NativePurchases.getProducts({
    productIdentifiers: Object.values(IOS_PRODUCTS),
    productType: PURCHASE_TYPE.SUBS,
  });
  return products;
}

export async function purchaseIosPlan(plan: IosPlan) {
  const { NativePurchases, PURCHASE_TYPE } = await plugin();
  return NativePurchases.purchaseProduct({
    productIdentifier: IOS_PRODUCTS[plan],
    productType: PURCHASE_TYPE.SUBS,
    quantity: 1,
  });
}

export async function restoreIosPurchases() {
  const { NativePurchases } = await plugin();
  await NativePurchases.restorePurchases();
}
