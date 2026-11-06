import { describe, expect, it } from "vitest";
import { FONT_COLORS, LIGHT_TEXT_COLOR, textVarValues } from "./font-color";

const NEUTRAL_VARS = [
  "--foreground",
  "--card-foreground",
  "--popover-foreground",
  "--secondary-foreground",
  "--muted-foreground",
  "--accent-foreground",
  "--sidebar-foreground",
  "--sidebar-accent-foreground",
];

describe("colore del testo e temi chiari", () => {
  it("con un tema chiaro il testo è nero per qualunque colore scelto", () => {
    for (const c of FONT_COLORS) {
      const values = textVarValues(c.id, true);
      for (const v of NEUTRAL_VARS) {
        expect(values[v]).toBe(LIGHT_TEXT_COLOR);
      }
    }
  });

  it("con un tema chiaro il testo è nero anche senza scelta", () => {
    const values = textVarValues(null, true);
    expect(values["--foreground"]).toBe(LIGHT_TEXT_COLOR);
    expect(values["--muted-foreground"]).toBe(LIGHT_TEXT_COLOR);
  });

  it("con un tema scuro vale il colore scelto", () => {
    expect(textVarValues("gold", false)["--foreground"]).toBe("#EAB308");
    expect(textVarValues("red", false)["--sidebar-foreground"]).toBe("#EF4444");
  });

  it("con un tema scuro e nessuna scelta resta il colore del tema", () => {
    const values = textVarValues(null, false);
    for (const v of NEUTRAL_VARS) {
      expect(values[v]).toBeNull();
    }
  });
});
