import { describe, expect, it } from "vitest";
import { isChatId } from "@/lib/chat-crypto";

describe("Chat ID", () => {
  it("accetta un Chat ID di 66 caratteri che inizia con 05", () => {
    expect(isChatId("05" + "a".repeat(64))).toBe(true);
  });
  it("rifiuta un indirizzo email o un ID troppo corto", () => {
    expect(isChatId("utente@mailcripty.com")).toBe(false);
    expect(isChatId("05abc")).toBe(false);
  });
});
