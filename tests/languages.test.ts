import { describe, expect, it } from "vitest";
import { LANGUAGE_CATALOG, aiActUrl, eurLexLanguage, isRtlLanguage } from "../src/lib/languages";
import { preferredLanguage } from "../src/lib/startup-preferences";
import { LOCALE_LOADERS } from "../src/lib/i18n/locales";
import { BASE_DICTS } from "../src/lib/i18n";

const codes = LANGUAGE_CATALOG.map((l) => l.code as string);
const EU_24 = ["bg", "cs", "da", "de", "el", "en", "es", "et", "fi", "fr", "ga", "hr", "hu", "it", "lt", "lv", "mt", "nl", "pl", "pt", "ro", "sk", "sl", "sv"];

describe("Lingue dell'interfaccia", () => {
  it("offre 70 lingue e varianti", () => {
    expect(new Set(codes).size).toBe(70);
    expect(codes).toHaveLength(70);
  });
  it("comprende Latino, Norvegese, Ebraico, Catalano, Islandese, Albanese e le varianti di Brasile, Hong Kong e America Latina", () => {
    for (const code of ["la", "nb", "he", "ca", "is", "sq", "pt-BR", "zh-HK", "es-419"]) expect(codes).toContain(code);
  });
  it("comprende le 24 lingue ufficiali UE, Esperanto e Klingon", () => {
    for (const code of [...EU_24, "eo", "tlh"]) expect(codes).toContain(code);
  });
  it("scrive da destra a sinistra solo arabo, ebraico, persiano e urdu", () => {
    expect(codes.filter(isRtlLanguage).sort()).toEqual(["ar", "fa", "he", "ur"]);
  });
  it("apre l'AI Act nella lingua scelta per le 24 lingue UE, in inglese per le altre", () => {
    expect(codes.filter((c) => eurLexLanguage(c) !== "EN").sort()).toEqual(EU_24.filter((c) => c !== "en").sort());
    expect(aiActUrl("pl")).toBe("https://eur-lex.europa.eu/legal-content/PL/TXT/?uri=CELEX:02024R1689-20260727");
    expect(aiActUrl("ja")).toBe("https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02024R1689-20260727");
  });
  it("riconosce la lingua del browser tra quelle nuove", () => {
    expect(preferredLanguage(null, ["sv-SE"])).toBe("sv");
    expect(preferredLanguage(null, ["zh-HK"])).toBe("zh-HK");
    expect(preferredLanguage(null, ["zh-Hant"])).toBe("zh-TW");
    expect(preferredLanguage(null, ["pt-BR"])).toBe("pt-BR");
    expect(preferredLanguage(null, ["pt-PT"])).toBe("pt");
    expect(preferredLanguage(null, ["es-MX"])).toBe("es-419");
    expect(preferredLanguage(null, ["es-ES"])).toBe("es");
    expect(preferredLanguage(null, ["no"])).toBe("nb");
    expect(preferredLanguage(null, ["he-IL"])).toBe("he");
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
