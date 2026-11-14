import { describe, expect, it } from "vitest";
import { canonicalMailAddress, editionFromHost, initialEditionLanguage, isMailCriptyAddress, SITE_EDITIONS } from "../src/lib/site-edition";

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
  it("ignora i punti su entrambi i domini ma non fonde due indirizzi distinti", () => {
    expect(canonicalMailAddress("Admin.Dev.Ai@MailCripty.eu")).toBe("admindevai@mailcripty.eu");
    expect(canonicalMailAddress("admin.dev.ai@mailcripty.com")).toBe("admindevai@mailcripty.com");
    expect(canonicalMailAddress("admin.dev.ai@mailcripty.eu")).not.toBe(canonicalMailAddress("admin.dev.ai@mailcripty.com"));
    expect(canonicalMailAddress("admin.dev.ai@apprentice.technology")).toBe("admin.dev.ai@apprentice.technology");
  });
  it("riconosce destinatari interni .eu e .com senza accettare refusi", () => {
    expect(isMailCriptyAddress("nome@mailcripty.eu")).toBe(true);
    expect(isMailCriptyAddress("nome@mailcripty.com")).toBe(true);
    expect(isMailCriptyAddress("nome@mailcripry.com")).toBe(false);
    expect(isMailCriptyAddress("nome@mailcripty.eu.attacker.test")).toBe(false);
  });
});