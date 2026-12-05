import { describe, expect, it } from "vitest";
import { LANGUAGE_CATALOG, aiActUrl, eurLexLanguage, isRtlLanguage } from "../src/lib/languages";
import { preferredLanguage } from "../src/lib/startup-preferences";
import { LOCALE_LOADERS } from "../src/lib/i18n/locales";
import { BASE_DICTS } from "../src/lib/i18n";

const codes = LANGUAGE_CATALOG.map((l) => l.code as string);
const EU_24 = ["bg", "cs", "da", "de", "el", "en", "es", "et", "fi", "fr", "ga", "hr", "hu", "it", "lt", "lv", "mt", "nl", "pl", "pt", "ro", "sk", "sl", "sv"];

describe("Lingue dell'interfaccia", () => {
  it("offre 60 lingue più l'inglese americano", () => {
    expect(new Set(codes).size).toBe(61);
    expect(codes.filter((c) => c !== "en-US")).toHaveLength(60);
  });
  it("comprende le 24 lingue ufficiali UE, Esperanto e Klingon", () => {
    for (const code of [...EU_24, "eo", "tlh"]) expect(codes).toContain(code);
  });
  it("scrive da destra a sinistra solo arabo, urdu e persiano", () => {
    expect(codes.filter(isRtlLanguage).sort()).toEqual(["ar", "fa", "ur"]);
  });
  it("apre l'AI Act nella lingua scelta per le 24 lingue UE, in inglese per le altre", () => {
    expect(codes.filter((c) => eurLexLanguage(c) !== "EN").sort()).toEqual(EU_24.filter((c) => c !== "en").sort());
    expect(aiActUrl("pl")).toBe("https://eur-lex.europa.eu/legal-content/PL/TXT/?uri=CELEX:02024R1689-20260727");
    expect(aiActUrl("ja")).toBe("https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02024R1689-20260727");
  });
  it("riconosce la lingua del browser tra quelle nuove", () => {
    expect(preferredLanguage(null, ["sv-SE"])).toBe("sv");
    expect(preferredLanguage(null, ["zh-HK"])).toBe("zh-TW");
    expect(preferredLanguage(null, ["zh-CN"])).toBe("zh");
    expect(preferredLanguage(null, ["tl-PH"])).toBe("fil");
    expect(preferredLanguage("tlh", ["it-IT"])).toBe("tlh");
    expect(preferredLanguage(null, ["xx"])).toBe("en");
  });
  it("ha i testi di ogni lingua: integrati o caricati su richiesta", () => {
    for (const code of codes) expect(Boolean(BASE_DICTS[code]) || Boolean(LOCALE_LOADERS[code]), code).toBe(true);
  });
  it("ogni lingua caricata su richiesta traduce tutte le chiavi dell'inglese", async () => {
    const keys = Object.keys(BASE_DICTS["en"] ?? {}).sort();
    for (const [code, load] of Object.entries(LOCALE_LOADERS)) {
      const bundle = (await load()).default;
      expect(Object.keys(bundle.core).sort(), code).toEqual(keys);
      expect(bundle.tutorial.pages, code).toHaveLength(6);
    }
  });
});
