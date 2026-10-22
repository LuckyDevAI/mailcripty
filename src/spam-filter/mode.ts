export type SpamMode = "normal" | "strict";

/** Legacy permissive settings become Normal when explicitly saved. */
export function normalizeSpamMode(severity: "permissive" | SpamMode): SpamMode {
  return severity === "strict" ? "strict" : "normal";
}

export function spamModeFromSwitch(strong: boolean): SpamMode {
  return strong ? "strict" : "normal";
}

/** Local scores use their own scale, separate from incoming server verdicts. */
export function localSpamThreshold(mode: SpamMode): number {
  return mode === "strict" ? 3.5 : 5;
}