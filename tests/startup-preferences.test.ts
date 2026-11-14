import { describe, expect, it } from "vitest";
import { parseEditionPreference, preferredLanguage } from "../src/lib/startup-preferences";

describe("Primo avvio e preferenze", () => {
  it("rileva l'italiano del browser indipendentemente dall'edizione", () => {
    expect(preferredLanguage(null, ["it-IT", "en-US"])).toBe("it");
  });
  it("mantiene la lingua scelta invece di rilevarla nuovamente", () => {
    expect(preferredLanguage("de", ["it-IT"])).toBe("de");
  });
  it("usa la prima lingua supportata e distingue inglese americano", () => {
    expect(preferredLanguage(null, ["ja-JP", "fr-CA"])).toBe("fr");
    expect(preferredLanguage(null, ["en-US"])).toBe("en-US");
    expect(preferredLanguage(null, ["ja-JP"])).toBe("en");
  });
  it("richiede una scelta esplicita .eu o .com senza inferirla dalla lingua", () => {
    expect(parseEditionPreference(null)).toBeNull();
    expect(parseEditionPreference("european")).toBe("european");
    expect(parseEditionPreference("international")).toBe("international");
    expect(parseEditionPreference("https://attacker.test")).toBeNull();
  });
});