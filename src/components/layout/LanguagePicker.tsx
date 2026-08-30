import { useEffect, useState } from "react";

export const LANGUAGES = [
  { code: "en", flag: "🇬🇧", label: "English" },
  { code: "zh", flag: "🇨🇳", label: "中文" },
  { code: "hi", flag: "🇮🇳", label: "हिन्दी" },
  { code: "es", flag: "🇪🇸", label: "Español" },
  { code: "fr", flag: "🇫🇷", label: "Français" },
  { code: "en-US", flag: "🇺🇸", label: "English (US)" },
  { code: "bn", flag: "🇧🇩", label: "বাংলা" },
  { code: "pt", flag: "🇵🇹", label: "Português" },
  { code: "ru", flag: "🇷🇺", label: "Русский" },
  { code: "de", flag: "🇩🇪", label: "Deutsch" },
  { code: "it", flag: "🇮🇹", label: "Italiano" },
] as const;

const STORAGE_KEY = "mailcripty.lang";

/** Selettore lingua: riconosce la lingua di sistema al primo avvio. */
export function LanguagePicker({ className = "" }: { className?: string }) {
  const [lang, setLang] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    const full = navigator.language || "it";
    const exact = LANGUAGES.find(
      (l) => l.code.toLowerCase() === full.toLowerCase(),
    )?.code;
    const base = full.slice(0, 2).toLowerCase();
    const initial =
      saved && LANGUAGES.some((l) => l.code === saved)
        ? saved
        : (exact ?? (LANGUAGES.some((l) => l.code === base) ? base : "it"));
    setLang(initial);
  }, []);

  useEffect(() => {
    if (!lang) return;
    localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <div className={`flex flex-wrap items-center gap-1 ${className}`} role="group" aria-label="Lingua">
      {LANGUAGES.map((l) => {
        const active = lang === l.code;
        return (
          <button
            key={l.code}
            type="button"
            onClick={() => setLang(l.code)}
            title={l.label}
            aria-label={l.label}
            aria-pressed={active}
            className={`rounded-md border px-1.5 py-0.5 text-base leading-none transition-colors ${
              active
                ? "border-primary bg-primary/10"
                : "border-transparent opacity-60 hover:opacity-100 hover:border-border"
            }`}
          >
            <span aria-hidden>{l.flag}</span>
          </button>
        );
      })}
    </div>
  );
}
