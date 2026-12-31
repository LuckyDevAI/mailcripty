import { describe, expect, it } from "vitest";
import { LANGUAGE_CATALOG, aiActUrl, eurLexLanguage, isRtlLanguage } from "../src/lib/languages";
import { preferredLanguage } from "../src/lib/startup-preferences";
import { LOCALE_LOADERS } from "../src/lib/i18n/locales";
import { BASE_DICTS } from "../src/lib/i18n";

const codes = LANGUAGE_CATALOG.map((l) => l.code as string);
const MAIN_20 = ["ar", "de", "en", "es", "fr", "hi", "id", "it", "ja", "ko", "nl", "pl", "pt", "ru", "th", "tr", "uk", "vi", "zh", "zh-TW"];

describe("Lingue dell'interfaccia", () => {
  it("offre solo le 20 lingue principali", () => {
    expect([...codes].sort()).toEqual(MAIN_20);
  });
  it("scrive da destra a sinistra solo l'arabo", () => {
    expect(codes.filter(isRtlLanguage)).toEqual(["ar"]);
  });
  it("apre l'AI Act nella lingua scelta se ufficiale UE, in inglese per le altre", () => {
    expect(codes.filter((c) => eurLexLanguage(c) !== "EN").sort()).toEqual(["de", "es", "fr", "it", "nl", "pl", "pt"]);
    expect(aiActUrl("pl")).toBe("https://eur-lex.europa.eu/legal-content/PL/TXT/?uri=CELEX:02024R1689-20260727");
    expect(aiActUrl("ja")).toBe("https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02024R1689-20260727");
  });
  it("porta le varianti del browser alla lingua principale", () => {
    for (const [tag, code] of [["en-US", "en"], ["pt-BR", "pt"], ["es-MX", "es"], ["zh-CN", "zh"], ["zh-Hans", "zh"], ["zh-Hant", "zh-TW"], ["zh-HK", "zh-TW"], ["xx", "en"]] as const)
      expect(preferredLanguage(null, [tag]), tag).toBe(code);
  });
  it("sostituisce una lingua salvata e poi ritirata senza lasciare l'utente bloccato", () => {
    expect(preferredLanguage("pt-BR", ["it-IT"])).toBe("pt");
    expect(preferredLanguage("es-419", ["it-IT"])).toBe("es");
    expect(preferredLanguage("zh-HK", ["it-IT"])).toBe("zh-TW");
    expect(preferredLanguage("sv", ["it-IT"])).toBe("it");
    expect(preferredLanguage("tlh", ["sv-SE"])).toBe("en");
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
