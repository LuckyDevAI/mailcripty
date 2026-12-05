import { describe, expect, it } from "vitest";
import { firstRunVisibility, parseEditionPreference, preferredLanguage } from "../src/lib/startup-preferences";

describe("Primo avvio e preferenze", () => {
  it("rileva l'italiano del browser indipendentemente dall'edizione", () => {
    expect(preferredLanguage(null, ["it-IT", "en-US"])).toBe("it");
  });
  it("mantiene la lingua scelta invece di rilevarla nuovamente", () => {
    expect(preferredLanguage("de", ["it-IT"])).toBe("de");
  });
  it("usa la prima lingua supportata e distingue inglese americano", () => {
    expect(preferredLanguage(null, ["xx-XX", "fr-CA"])).toBe("fr");
    expect(preferredLanguage(null, ["en-US"])).toBe("en-US");
    expect(preferredLanguage(null, ["xx-XX"])).toBe("en");
  });
  it("richiede una scelta esplicita .eu o .com senza inferirla dalla lingua", () => {
    expect(parseEditionPreference(null)).toBeNull();
    expect(parseEditionPreference("european")).toBe("european");
    expect(parseEditionPreference("international")).toBe("international");
    expect(parseEditionPreference("https://attacker.test")).toBeNull();
  });
  it("offre automaticamente i cookie solo nella prima pagina o /home prima del login", () => {
    const state = { signedIn: false, accountReady: true, authenticatedPage: false };
    expect(firstRunVisibility({ ...state, pathname: "/" }).cookies).toBe(true);
    expect(firstRunVisibility({ ...state, pathname: "/home" }).cookies).toBe(true);
    expect(firstRunVisibility({ ...state, pathname: "/login" }).cookies).toBe(false);
    expect(firstRunVisibility({ ...state, pathname: "/privacy" }).cookies).toBe(false);
    expect(firstRunVisibility({ ...state, signedIn: true, pathname: "/home" }).cookies).toBe(false);
  });
  it("offre l'edizione solo dopo il login in una pagina autenticata", () => {
    const state = { signedIn: true, accountReady: true, authenticatedPage: true, pathname: "/dashboard" };
    expect(firstRunVisibility(state).edition).toBe(true);
    expect(firstRunVisibility({ ...state, signedIn: false }).edition).toBe(false);
    expect(firstRunVisibility({ ...state, authenticatedPage: false, pathname: "/home" }).edition).toBe(false);
  });
  it("attende la sincronizzazione account senza sovrapporre le finestre", () => {
    for (const signedIn of [false, true]) {
      expect(firstRunVisibility({ signedIn, accountReady: false, authenticatedPage: true, pathname: "/" })).toEqual({ cookies: false, edition: false });
      const visibility = firstRunVisibility({ signedIn, accountReady: true, authenticatedPage: true, pathname: "/" });
      expect(visibility.cookies && visibility.edition).toBe(false);
    }
  });
});