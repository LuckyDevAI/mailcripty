import { describe, expect, test } from "bun:test";
import { localSpamThreshold, normalizeSpamMode, spamModeFromSwitch } from "../src/spam-filter/mode";

describe("unified spam modes", () => {
  test("offers only Normal and Strong through the switch", () => {
    expect(spamModeFromSwitch(false)).toBe("normal");
    expect(spamModeFromSwitch(true)).toBe("strict");
  });

  test("maps the legacy permissive mode to Normal, never Strong", () => {
    expect(normalizeSpamMode("permissive")).toBe("normal");
    expect(normalizeSpamMode("normal")).toBe("normal");
    expect(normalizeSpamMode("strict")).toBe("strict");
  });

  test("Strong also catches a local score which Normal allows", () => {
    const score = 4;
    expect(score >= localSpamThreshold(spamModeFromSwitch(false))).toBe(false);
    expect(score >= localSpamThreshold(spamModeFromSwitch(true))).toBe(true);
  });
});