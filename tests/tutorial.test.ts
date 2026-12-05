import { describe, expect, it } from "vitest";
import { TUTORIAL_PAGE_COUNT, tutorialAutoOpen, tutorialStep } from "../src/lib/tutorial";

const ready = { done: null, later: null, signedIn: true, accountReady: true, authenticatedPage: true, editionPending: false };

describe("Tutorial dei primi avvii", () => {
  it("ha 6 pagine", () => {
    expect(TUTORIAL_PAGE_COUNT).toBe(6);
  });
  it("si apre da solo ai primi avvii dopo l'accesso", () => {
    expect(tutorialAutoOpen(ready)).toBe(true);
  });
  it("«Salta» non lo ripropone più", () => {
    expect(tutorialAutoOpen({ ...ready, done: "done" })).toBe(false);
  });
  it("«Ricordamelo più tardi» lo nasconde ora e lo ripropone al prossimo avvio", () => {
    expect(tutorialAutoOpen({ ...ready, later: "1" })).toBe(false);
    expect(tutorialAutoOpen({ ...ready, later: null })).toBe(true);
  });
  it("non compare ai visitatori né sopra la scelta dell'edizione", () => {
    expect(tutorialAutoOpen({ ...ready, signedIn: false })).toBe(false);
    expect(tutorialAutoOpen({ ...ready, authenticatedPage: false })).toBe(false);
    expect(tutorialAutoOpen({ ...ready, editionPending: true })).toBe(false);
  });
  it("pagina successiva e precedente restano entro la prima e l'ultima", () => {
    expect(tutorialStep(0, "next")).toBe(1);
    expect(tutorialStep(1, "prev")).toBe(0);
    expect(tutorialStep(0, "prev")).toBe(0);
    expect(tutorialStep(5, "next")).toBe(5);
    expect(tutorialStep(2, 4)).toBe(4);
  });
});
