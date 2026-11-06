import { useCallback, useEffect, useState } from "react";

export const FONT_COLORS = [
  { id: "white", name: "Bianco", hex: "#FFFFFF" },
  { id: "gold", name: "Oro", hex: "#EAB308" },
  { id: "green", name: "Verde", hex: "#22C55E" },
  { id: "red", name: "Rosso", hex: "#EF4444" },
  { id: "blue", name: "Blu", hex: "#3B82F6" },
  { id: "black", name: "Nero", hex: "#0A0A0A" },
] as const;

const KEY = "mailcripty:font-color";
// Tutte le variabili di testo "neutre": il colore scelto vale in tutta l'app.
// Restano escluse le scritte sopra bottoni colorati (primary/destructive/success/gold…),
// che devono mantenere il contrasto con il proprio sfondo.
const VARS = [
  "--foreground",
  "--card-foreground",
  "--popover-foreground",
  "--secondary-foreground",
  "--muted-foreground",
  "--accent-foreground",
  "--sidebar-foreground",
  "--sidebar-accent-foreground",
];
const EVT = "mailcripty:font-color";

/** Con i temi chiari le scritte sono nere, sempre: la scelta della palette vale solo nei temi scuri. */
export const LIGHT_TEXT_COLOR = "#0A0A0A";

/**
 * Valori effettivi delle variabili di testo.
 * `light` = tema chiaro attivo; `null` significa "lascia il colore del tema".
 */
export function textVarValues(id: string | null, light: boolean): Record<string, string | null> {
  if (light) {
    return Object.fromEntries(VARS.map((v) => [v, LIGHT_TEXT_COLOR]));
  }
  const c = FONT_COLORS.find((x) => x.id === id);
  return Object.fromEntries(VARS.map((v) => [v, c ? c.hex : null]));
}

/** Il tema attivo è chiaro? Lo dice la classe `dark` applicata da `applyTheme`. */
export function isLightTheme(): boolean {
  if (typeof document === "undefined") return false;
  return !document.documentElement.classList.contains("dark");
}

export function applyFontColor(id: string | null) {
  if (typeof document === "undefined") return;
  const s = document.documentElement.style;
  const values = textVarValues(id, isLightTheme());
  for (const v of VARS) {
    const value = values[v];
    if (value) s.setProperty(v, value);
    else s.removeProperty(v);
  }
}

export function readFontColor(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function useFontColor() {
  const [color, setState] = useState<string | null>(null);
  useEffect(() => {
    setState(readFontColor());
    const on = () => setState(readFontColor());
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, []);
  const setColor = useCallback((id: string | null) => {
    try {
      if (id) window.localStorage.setItem(KEY, id);
      else window.localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    applyFontColor(id);
    setState(id);
    window.dispatchEvent(new Event(EVT));
  }, []);
  return { color, setColor };
}
