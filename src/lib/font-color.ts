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

export function applyFontColor(id: string | null) {
  if (typeof document === "undefined") return;
  const c = FONT_COLORS.find((x) => x.id === id);
  const s = document.documentElement.style;
  for (const v of VARS) c ? s.setProperty(v, c.hex) : s.removeProperty(v);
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
