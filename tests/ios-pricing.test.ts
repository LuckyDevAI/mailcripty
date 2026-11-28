import { describe, expect, it } from "vitest";
import { IOS_OFFER, iosOfferText } from "../src/lib/ios-pricing";

describe("offerta iOS", () => {
  it("Pro: 30 giorni gratis, 9,99 € 1° anno, poi ogni 6 mesi", () => {
    expect(IOS_OFFER.pro).toEqual({ price: "9,99 €", trialDays: 30, introMonths: 12, renewMonths: 6 });
    expect(iosOfferText("pro")).toContain("9,99 € ogni 6 mesi");
  });
  it("Top: 30 giorni gratis, 39,99 € 1° anno, poi ogni 6 mesi", () => {
    expect(IOS_OFFER.top).toEqual({ price: "39,99 €", trialDays: 30, introMonths: 12, renewMonths: 6 });
    expect(iosOfferText("top")).toContain("39,99 € per il 1° anno");
  });
});
