import { describe, expect, test } from "bun:test";
import { splitTranslationText, isUsableTranslation, restoreTranslatedPart } from "../src/lib/translation-text";

describe("private local translation", () => {
  test("keeps links and addresses outside model input, including surrounding punctuation", () => {
    const text = "An email (admin@example.it) was removed. Visit https://github.com/settings/emails to review it.";
    const parts = splitTranslationText(text);
    expect(parts.map((part) => part.text).join("")).toBe(text);
    expect(parts.filter((part) => !part.translate).map((part) => part.text)).toContain("admin@example.it");
    expect(parts.filter((part) => !part.translate).map((part) => part.text)).toContain("https://github.com/settings/emails");
    expect(parts.filter((part) => part.translate).some((part) => /https|@|LINK/.test(part.text))).toBe(false);
  });
  test("bounds long input without dropping text", () => {
    const source = "This is a long email. ".repeat(100);
    const parts = splitTranslationText(source);
    expect(parts.map((part) => part.text).join("")).toBe(source);
    expect(parts.filter((part) => part.translate).every((part) => part.text.length <= 320)).toBe(true);
  });
  test("rejects the repetition and broken placeholders shown in the screenshot", () => {
    expect(isUsableTranslation("Hey toptickets!", "Ehi Toptickets" + "!".repeat(100))).toBe(false);
    expect(isUsableTranslation("Thanks, The GitHub Team", "Il team GitHub di di di di di di di di di di di di")).toBe(false);
    expect(isUsableTranslation("Visit the website", "Visita.LINK")).toBe(false);
    expect(isUsableTranslation("Hey there!", "Ciao!")).toBe(true);
  });
  test("restores spacing at protected token boundaries", () => {
    expect(restoreTranslatedPart(" Visit ", "Visita")).toBe(" Visita ");
  });
});