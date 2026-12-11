import { useState } from "react";
import { initializePaddle, getPaddlePriceId } from "@/lib/paddle";
import { isCheckoutOrigin } from "@/lib/site-edition";
import { PLANS_WEB_URL, isDesktopApp, isMobileApp } from "@/lib/platform";

export function usePaddleCheckout() {
  const [loading, setLoading] = useState(false);

  const openCheckout = async (options: {
    priceId: string;
    quantity?: number;
    customerEmail?: string | undefined;
    customData?: Record<string, string>;
    successUrl?: string;
    address?: { countryCode: string; postalCode?: string; firstLine?: string; city?: string; region?: string };
    business?: { name: string; taxIdentifier: string };
  }) => {
    if (isMobileApp() || isDesktopApp()) throw new Error("I pagamenti sono disponibili solo nel browser.");
    if (!isCheckoutOrigin(window.location.origin)) {
      window.location.assign(PLANS_WEB_URL);
      return;
    }
    setLoading(true);
    try {
      await initializePaddle();
      const paddlePriceId = await getPaddlePriceId(options.priceId);

      window.Paddle.Checkout.open({
        items: [{ priceId: paddlePriceId, quantity: options.quantity ?? 1 }],
        customer: options.customerEmail
          ? { email: options.customerEmail, ...(options.address ? { address: options.address } : {}), ...(options.business ? { business: options.business } : {}) }
          : undefined,
        customData: options.customData,
        settings: {
          displayMode: "overlay",
          successUrl: options.successUrl || `${window.location.origin}/dashboard?checkout=success`,
          allowLogout: false,
          variant: "one-page",
        },
      });
    } finally {
      setLoading(false);
    }
  };

  return { openCheckout, loading };
}
