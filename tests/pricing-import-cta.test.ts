import { describe, expect, it } from "vitest";
import { CONTACT_TOPICS } from "../src/lib/contact.functions";
import { SUPPORT_TOPICS } from "../src/lib/support-ticket";
import { BASE_DICTS } from "../src/lib/i18n";
import { LOCALE_LOADERS } from "../src/lib/i18n/locales";

const KEYS = ["pricing.importCta", "contact.topic.migrazione"] as const;

describe("Richiesta di importazione email da altra piattaforma", () => {
  it("offre l'argomento importazione in entrambi i moduli", () => {
    expect(CONTACT_TOPICS).toContain("migrazione");
    expect(SUPPORT_TOPICS).toContain("migrazione");
  });

  it("ha la frase in ogni lingua integrata", () => {
    for (const [code, dict] of Object.entries(BASE_DICTS)) {
      for (const key of KEYS) expect(dict[key]?.trim(), `${code}/${key}`).toBeTruthy();
    }
  });

  it("ha la frase in ogni lingua caricata su richiesta", async () => {
    for (const [code, load] of Object.entries(LOCALE_LOADERS)) {
      const bundle = (await load()).default;
      for (const key of KEYS) expect(bundle.core[key]?.trim(), `${code}/${key}`).toBeTruthy();
    }
  });
});
