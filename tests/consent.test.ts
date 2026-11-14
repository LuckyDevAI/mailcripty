// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  Object.defineProperty(navigator, "globalPrivacyControl", { value: false, configurable: true });
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, text: async () => `h=${location.hostname}\nloc=IT\n` })));
  vi.stubGlobal("gtag", vi.fn());
});

describe("Scelte statistiche e segnali privacy", () => {
  it("in Italia non autorizza statistiche senza una risposta", async () => {
    const consent = await import("../src/lib/consent");
    expect(await consent.needsAnswer(["analytics"])).toBe(true);
    expect(await consent.canTrack("analytics")).toBe(false);
  });
  it("Accetta concede solo le statistiche, non la pubblicità", async () => {
    const consent = await import("../src/lib/consent");
    consent.saveChoices({ analytics: "granted" });
    expect(await consent.canTrack("analytics")).toBe(true);
    expect(consent.readChoice("advertising")).toBeNull();
    expect(await consent.canTrack("advertising")).toBe(false);
    expect(window.gtag).toHaveBeenCalledWith("consent", "update", { analytics_storage: "granted" });
  });
  it("Rifiuta revoca una precedente accettazione senza ricaricare", async () => {
    const consent = await import("../src/lib/consent");
    consent.saveChoices({ analytics: "granted" });
    const changed = vi.fn();
    const unsubscribe = consent.onConsentChange(changed);
    consent.saveChoices({ analytics: "denied" });
    expect(await consent.canTrack("analytics")).toBe(false);
    expect(changed).toHaveBeenCalledTimes(1);
    expect(window.gtag).toHaveBeenLastCalledWith("consent", "update", { analytics_storage: "denied" });
    unsubscribe();
  });
  it("il segnale privacy del browser prevale sull'accettazione", async () => {
    const consent = await import("../src/lib/consent");
    consent.saveChoices({ analytics: "granted" });
    Object.defineProperty(navigator, "globalPrivacyControl", { value: true, configurable: true });
    expect(consent.readChoice("analytics")).toBe("denied");
    expect(await consent.canTrack("analytics")).toBe(false);
    expect(await consent.needsAnswer(["analytics"])).toBe(false);
  });
  it("Canada e localizzazione fallita richiedono una risposta", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, text: async () => `h=${location.hostname}\nloc=CA\n` })));
    const consent = await import("../src/lib/consent");
    expect(await consent.canTrack("analytics")).toBe(false);
    vi.resetModules();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    const unknown = await import("../src/lib/consent");
    expect(await unknown.needsAnswer(["analytics"])).toBe(true);
    expect(await unknown.canTrack("analytics")).toBe(false);
  });
});