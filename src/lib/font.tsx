import { applyFontColor, readFontColor } from "@/lib/font-color";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type FontId =
  | "space-grotesk"
  | "oswald"
  | "barlow-condensed"
  | "jetbrains-mono"
  | "syne"
  | "antonio"
  | "bebas"
  | "outfit"
  | "dm-sans"
  | "space-mono";

export type FontDef = {
  id: FontId;
  /** Nome commerciale del carattere */
  name: string;
  /** Stile in MAIUSCOLO mostrato accanto al nome */
  style: string;
  /** Valore CSS completo da assegnare a --font-sans */
  stack: string;
};

export const FONTS: FontDef[] = [
  {
    id: "space-grotesk",
    name: "Space Grotesk",
    style: "GEOMETRICO",
    stack: '"Space Grotesk", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: "oswald",
    name: "Oswald",
    style: "ALTO E STRETTO",
    stack: '"Oswald", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: "barlow-condensed",
    name: "Barlow Condensed",
    style: "CONDENSATO",
    stack: '"Barlow Condensed", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: "jetbrains-mono",
    name: "JetBrains Mono",
    style: "FISSO",
    stack: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  },
  {
    id: "syne",
    name: "Syne",
    style: "BOLD",
    stack: '"Syne", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: "antonio",
    name: "Antonio",
    style: "MOLTO ALTO",
    stack: '"Antonio", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: "bebas",
    name: "Bebas Neue",
    style: "BOLD CONDENSATO",
    stack: '"Bebas Neue", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: "outfit",
    name: "Outfit",
    style: "MORBIDO",
    stack: '"Outfit", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: "dm-sans",
    name: "DM Sans",
    style: "NEUTRO",
    stack: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: "space-mono",
    name: "Space Mono",
    style: "FISSO RETRO",
    stack: '"Space Mono", ui-monospace, SFMono-Regular, monospace',
  },
];

export const DEFAULT_FONT: FontId = "space-grotesk";
const STORAGE_KEY = "mailcripty:font";

type Ctx = {
  font: FontId;
  setFont: (id: FontId) => void;
};

const FontContext = createContext<Ctx | null>(null);

function applyFont(id: FontId) {
  if (typeof document === "undefined") return;
  const def = FONTS.find((f) => f.id === id);
  if (!def) return;
  document.documentElement.style.setProperty("--font-sans", def.stack);
}

export function FontProvider({ children }: { children: ReactNode }) {
  const [font, setFontState] = useState<FontId>(DEFAULT_FONT);

  useEffect(() => {
    applyFontColor(readFontColor());
    let saved: FontId | null = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY) as FontId | null;
    } catch {
      saved = null;
    }
    if (saved && FONTS.some((f) => f.id === saved)) {
      setFontState(saved);
      applyFont(saved);
    } else {
      applyFont(DEFAULT_FONT);
    }
  }, []);

  const setFont = useCallback((id: FontId) => {
    setFontState(id);
    applyFont(id);
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(() => ({ font, setFont }), [font, setFont]);

  return <FontContext.Provider value={value}>{children}</FontContext.Provider>;
}

export function useFont(): Ctx {
  const ctx = useContext(FontContext);
  if (!ctx) return { font: DEFAULT_FONT, setFont: () => {} };
  return ctx;
}
