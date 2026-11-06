import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { applyFontColor, readFontColor } from "@/lib/font-color";

export type ThemeId =
  | "default"
  | "light"
  | "scuderia"
  | "royal-gold"
  | "rainbow"
  | "platis-gialos"
  | "sun-yellow"
  | "maddalena"
  | "green-earth"
  | "emerald"
  | "coffee"
  | "blue-topaz"
  | "mono"
  | "mobile-os";

export type ThemeDef = {
  id: ThemeId;
  name: string;
  emoji: string;
  /** Optional CSS filter applied to the emoji (e.g. tinting a moon orange) */
  emojiFilter?: string;
  /** CSS color for the round swatch */
  dot: string;
  mode: "dark" | "light";
};

export const THEMES: ThemeDef[] = [
  { id: "default", name: "Default", emoji: "🛡️", dot: "oklch(0.62 0.19 258)", mode: "dark" },
  { id: "light", name: "Light", emoji: "☀️", dot: "oklch(0.95 0.01 250)", mode: "light" },
  { id: "scuderia", name: "Scuderia", emoji: "🔴", dot: "rgb(255, 5, 3)", mode: "dark" },
  { id: "royal-gold", name: "Royal Gold", emoji: "✨", dot: "oklch(0.79 0.15 85)", mode: "dark" },
  { id: "rainbow", name: "Rainbow", emoji: "🌈", dot: "linear-gradient(135deg,#4f46e5,#e94560,#f7931e)", mode: "dark" },
  { id: "platis-gialos", name: "Platis Gialos", emoji: "🏖️", dot: "oklch(0.85 0.17 100)", mode: "light" },
  {
    id: "sun-yellow",
    name: "Orange Moon",
    emoji: "🌙",
    emojiFilter: "hue-rotate(-45deg) saturate(3.5)",
    dot: "rgb(255, 145, 0)",
    mode: "light",
  },
  { id: "maddalena", name: "Maddalena Beach", emoji: "🌸", dot: "oklch(0.78 0.12 350)", mode: "light" },
  { id: "green-earth", name: "Green Earth", emoji: "🌍", dot: "oklch(0.45 0.13 150)", mode: "dark" },
  { id: "emerald", name: "Emerald", emoji: "🌿", dot: "oklch(0.72 0.19 155)", mode: "dark" },
  { id: "coffee", name: "Coffee Break", emoji: "☕", dot: "oklch(0.52 0.11 50)", mode: "dark" },
  { id: "blue-topaz", name: "Blue Topaz", emoji: "💎", dot: "oklch(0.66 0.19 245)", mode: "dark" },
  { id: "mono", name: "Black & White", emoji: "⚪", dot: "oklch(0.90 0 0)", mode: "dark" },
  { id: "mobile-os", name: "Mobile OS", emoji: "📱", dot: "oklch(0.60 0.19 255)", mode: "light" },
];

const STORAGE_KEY = "mailcripty:theme";

type Ctx = {
  theme: ThemeId;
  setTheme: (id: ThemeId) => void;
  toggleMode: () => void;
  mode: "dark" | "light";
};

const ThemeContext = createContext<Ctx | null>(null);

function applyTheme(id: ThemeId) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  THEMES.forEach((t) => root.classList.remove(`theme-${t.id}`));
  if (id !== "default") root.classList.add(`theme-${id}`);
  const def = THEMES.find((t) => t.id === id);
  root.classList.toggle("dark", (def?.mode ?? "dark") === "dark");
  // Il colore effettivo delle scritte segue il tema: nero fisso nei temi chiari.
  applyFontColor(readFontColor());
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>("default");

  useEffect(() => {
    let saved: ThemeId | null = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY) as ThemeId | null;
    } catch {
      saved = null;
    }
    if (saved && THEMES.some((t) => t.id === saved)) {
      setThemeState(saved);
      applyTheme(saved);
    } else {
      applyTheme("default");
    }
  }, []);

  const setTheme = useCallback((id: ThemeId) => {
    setThemeState(id);
    applyTheme(id);
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      /* ignore */
    }
  }, []);

  const mode: "dark" | "light" = THEMES.find((t) => t.id === theme)?.mode ?? "dark";

  const toggleMode = useCallback(() => {
    setTheme(mode === "dark" ? "light" : "default");
  }, [mode, setTheme]);

  const value = useMemo(() => ({ theme, setTheme, toggleMode, mode }), [theme, setTheme, toggleMode, mode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Ctx {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return { theme: "default", setTheme: () => {}, toggleMode: () => {}, mode: "dark" };
  }
  return ctx;
}
