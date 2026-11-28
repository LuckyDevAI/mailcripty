import { describe, expect, it } from "vitest";
import { CHAT_TIMERS, isChatId } from "@/lib/chat-crypto";

describe("timer di autodistruzione", () => {
  it("offre 1 mese pari a 30 giorni", () => {
    expect(CHAT_TIMERS).toContainEqual({ label: "1 mese", ms: 2_592_000_000 });
  });

  it("offre 3 mesi pari a 90 giorni", () => {
    expect(CHAT_TIMERS).toContainEqual({ label: "3 mesi", ms: 7_776_000_000 });
  });

  it("offre 1 anno pari a 365 giorni", () => {
    expect(CHAT_TIMERS).toContainEqual({ label: "1 anno", ms: 31_536_000_000 });
  });
});

describe("Chat ID", () => {
  it("accetta un Chat ID di 66 caratteri che inizia con 05", () => {
    expect(isChatId("05" + "a".repeat(64))).toBe(true);
  });
  it("rifiuta un indirizzo email o un ID troppo corto", () => {
    expect(isChatId("utente@mailcripty.com")).toBe(false);
    expect(isChatId("05abc")).toBe(false);
  });
});
