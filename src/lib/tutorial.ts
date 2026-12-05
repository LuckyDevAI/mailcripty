/** Stato del tutorial dei primi avvii: preferenza locale del dispositivo. */
export const TUTORIAL_DONE_KEY = "mailcripty.tutorial.v1";
export const TUTORIAL_LATER_KEY = "mailcripty.tutorial.later";
export const TUTORIAL_OPEN_EVENT = "mailcripty:tutorial-open";
export const TUTORIAL_PAGE_COUNT = 6;

/** «Salta» e la fine del percorso valgono per sempre; «Ricordamelo più tardi» solo per la sessione in corso. */
export function tutorialAutoOpen({ done, later, signedIn, accountReady, authenticatedPage, editionPending }: {
  done: string | null;
  later: string | null;
  signedIn: boolean;
  accountReady: boolean;
  authenticatedPage: boolean;
  editionPending: boolean;
}): boolean {
  if (done === "done" || later === "1") return false;
  return signedIn && accountReady && authenticatedPage && !editionPending;
}

export function tutorialStep(current: number, move: "next" | "prev" | number): number {
  const target = move === "next" ? current + 1 : move === "prev" ? current - 1 : move;
  if (!Number.isInteger(target)) return current;
  return Math.min(TUTORIAL_PAGE_COUNT - 1, Math.max(0, target));
}
