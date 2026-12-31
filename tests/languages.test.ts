import { describe, expect, it } from "vitest";
import { LANGUAGE_CATALOG, aiActUrl, eurLexLanguage, isRtlLanguage } from "../src/lib/languages";
import { preferredLanguage } from "../src/lib/startup-preferences";
import { LOCALE_LOADERS } from "../src/lib/i18n/locales";
import { BASE_DICTS } from "../src/lib/i18n";
import { CALENDAR_BASE, calendarCopy, formatCalendarReminder } from "../src/lib/i18n-calendar";
import { SECTIONS_BASE } from "../src/lib/i18n-sections";
import { tutorialText } from "../src/lib/i18n-tutorial";
import { ensureLocale } from "../src/lib/i18n/locales";
import { getUiCopy } from "../src/lib/ui-copy";

/** Percorsi e segnaposto di ogni testo: due lingue complete hanno la stessa struttura. */
const shape = (value: unknown, path = ""): string[] =>
  typeof value === "string"
    ? [`${path}${value.trim() ? "" : " vuoto"} ${(value.match(/\{\w+\}/g) ?? []).sort().join()}`]
    : Object.entries(value as object).flatMap(([key, child]) => shape(child, `${path}.${key}`)).sort();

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
  it("ogni lingua integrata traduce tutte le chiavi dell'inglese, sezione download compresa", () => {
    const keys = Object.keys(BASE_DICTS["en"] ?? {}).sort();
    for (const [code, dict] of Object.entries(BASE_DICTS)) expect(Object.keys(dict).sort(), code).toEqual(keys);
  });
  it("calendario, guida e sezioni non ricadono sull'inglese in nessuna lingua", async () => {
    const english = tutorialText("en");
    for (const code of codes.filter((c) => c !== "it" && c !== "en")) {
      await ensureLocale(code);
      const copy = getUiCopy(code);
      expect(shape(copy?.calendar ?? {}), code).toEqual(shape(CALENDAR_BASE));
      for (const key of ["interop", "spamAi", "region"] as const)
        expect(shape(copy?.[key] ?? {}), `${code} ${key}`).toEqual(shape(SECTIONS_BASE[key]));
      const guide = tutorialText(code);
      expect(guide.metaDesc, code).not.toBe(english.metaDesc);
      expect(guide.pages.map((p) => p.points.length), code).toEqual([3, 3, 3, 3, 3, 3]);
      expect(guide.pageOf(2, 6), code).toMatch(/2.*6|6.*2/);
    }
  });
  it("i promemoria usano il plurale corretto della lingua", async () => {
    await ensureLocale("pl");
    expect(formatCalendarReminder(180, calendarCopy("pl"))).toBe("3 godziny");
    expect(formatCalendarReminder(300, calendarCopy("pl"))).toBe("5 godzin");
    expect(formatCalendarReminder(1440, calendarCopy("it"))).toBe("1 giorno");
  });
});
