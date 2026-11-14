import { describe, expect, it } from "vitest";
import { canonicalMailAddress, editionFromHost, editionFromRequestHost, initialEditionLanguage, isCheckoutOrigin, isMailCriptyAddress, SITE_EDITIONS, twinMailAddresses } from "../src/lib/site-edition";

describe("Edizioni MailCripty condivise", () => {
  it("mailcripty.eu e www.mailcripty.eu identificano l'edizione europea", () => {
    expect(editionFromHost("mailcripty.eu")).toBe("european");
    expect(editionFromHost("www.mailcripty.eu")).toBe("european");
    expect(editionFromHost("MAILCRIPTY.EU:443")).toBe("european");
    expect(SITE_EDITIONS.european.mailDomain).toBe("@mailcripty.eu");
  });
  it("mailcripty.com è internazionale, senza accettare domini somiglianti", () => {
    expect(editionFromHost("mailcripty.com")).toBe("international");
    expect(editionFromHost("mailcripty.eu.attacker.test")).toBe("international");
    expect(SITE_EDITIONS.international.mailDomain).toBe("@mailcripty.com");
  });
  it("parte in italiano su .eu e in inglese su .com salvo una scelta salvata", () => {
    expect(initialEditionLanguage("european", null)).toBe("it");
    expect(initialEditionLanguage("international", null)).toBe("en");
    expect(initialEditionLanguage("european", "de")).toBe("de");
    expect(initialEditionLanguage("international", "it")).toBe("it");
  });
  it("lo stesso prefisso .com/.eu identifica una sola casella ignorando i punti", () => {
    expect(canonicalMailAddress("Admin.Dev.Ai@MailCripty.eu")).toBe("admindevai@mailcripty.com");
    expect(canonicalMailAddress("admin.dev.ai@mailcripty.com")).toBe("admindevai@mailcripty.com");
    expect(canonicalMailAddress("admin.dev.ai@mailcripty.eu")).toBe(canonicalMailAddress("admin.dev.ai@mailcripty.com"));
    expect(canonicalMailAddress("admin.dev.ai@apprentice.technology")).toBe("admin.dev.ai@apprentice.technology");
  });
  it("genera le due varianti mantenendo il prefisso originale", () => {
    expect(twinMailAddresses("Algeri.Luca@MailCripty.eu")).toEqual(["algeri.luca@mailcripty.com", "algeri.luca@mailcripty.eu"]);
  });
  it("non duplica gli indirizzi aziendali", () => {
    expect(twinMailAddresses("admin.dev.ai@apprentice.technology")).toEqual(["admin.dev.ai@apprentice.technology"]);
  });
  it("riconosce destinatari interni .eu e .com senza accettare refusi", () => {
    expect(isMailCriptyAddress("nome@mailcripty.eu")).toBe(true);
    expect(isMailCriptyAddress("nome@mailcripty.com")).toBe(true);
    expect(isMailCriptyAddress("nome@mailcripry.com")).toBe(false);
    expect(isMailCriptyAddress("nome@mailcripty.eu.attacker.test")).toBe(false);
  });
  it("i domini pubblici ignorano gli header di inoltro, consentiti solo nelle prove locali", () => {
    expect(editionFromRequestHost("mailcripty.com", "mailcripty.eu")).toBe("international");
    expect(editionFromRequestHost("mailcripty.eu", "mailcripty.com")).toBe("european");
    expect(editionFromRequestHost("localhost", "mailcripty.eu")).toBe("european");
    expect(editionFromRequestHost("localhost", "mailcripty.eu.attacker.test")).toBe("international");
  });
  it("mantiene i pagamenti esclusivamente sul dominio internazionale approvato", () => {
    expect(isCheckoutOrigin("https://mailcripty.com")).toBe(true);
    expect(isCheckoutOrigin("https://mailcripty.eu")).toBe(false);
    expect(isCheckoutOrigin("https://mailcripty.com.attacker.test")).toBe(false);
    expect(isCheckoutOrigin("http://mailcripty.com")).toBe(false);
  });
});