import { describe, expect, it } from "vitest";
import { iosOfferText, IOS_OFFER } from "../src/lib/ios-pricing";
import { PLANS } from "../src/lib/plans";

describe("piani", () => {
  it("Pro (per i professionisti): 19,99 € all'anno con 15 GB", () => {
    expect(PLANS.pro.priceEurYear).toBe(19.99);
    expect(PLANS.pro.quotaBytes).toBe(15 * 1024 ** 3);
    expect(IOS_OFFER.pro.price).toBe("19,99 €");
  });
  it("Top (il piano più alto): 39,99 € all'anno con 40 GB", () => {
    expect(PLANS.top.priceEurYear).toBe(39.99);
    expect(PLANS.top.quotaBytes).toBe(40 * 1024 ** 3);
    expect(IOS_OFFER.top.price).toBe("39,99 €");
  });
  it("30 giorni di prova, poi annuale", () => {
    expect(iosOfferText("top")).toBe("Inizia il tuo abbonamento con 30 giorni di prova gratuita, poi 39,99 € all'anno, salvo disdetta.");
  });
});
