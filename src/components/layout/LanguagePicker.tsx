import { useEffect, useRef, useState } from "react";
import { ChevronDown, Languages } from "lucide-react";
import { LANGUAGES, useI18n } from "@/lib/i18n";

/** Codice paese (ISO 3166) usato per l'icona bandiera di ogni lingua. */
const COUNTRY: Record<string, string> = {
  en: "gb",
  zh: "cn",
  hi: "in",
  es: "es",
  fr: "fr",
  "en-US": "us",
  bn: "bd",
  pt: "pt",
  ru: "ru",
  de: "de",
  it: "it",
};

function Flag({ code, className = "h-3 w-5" }: { code: string; className?: string }) {
  const cc = COUNTRY[code] ?? "gb";
  return (
    <img
      src={`https://flagcdn.com/w40/${cc}.png`}
      alt=""
      aria-hidden
      loading="lazy"
      width={20}
      height={12}
      className={`${className} rounded-[2px] object-cover`}
    />
  );
}

/** Selettore lingua a tendina: riconosce la lingua di sistema al primo avvio. */
export function LanguagePicker({ className = "" }: { className?: string }) {
  const { lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Language"
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-7 items-center gap-1.5 rounded-md border border-border px-2 py-0.5 text-[11px] leading-tight transition-colors hover:border-primary hover:bg-surface-raised"
      >
        <Languages className="size-3 text-primary" />
        <Flag code={lang} className="h-2.5 w-3.5" />
        <span className="font-medium">Language</span>
        <ChevronDown className={`size-2.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <div
        role="menu"
        className={`absolute right-0 top-full z-50 mt-2 max-h-80 w-48 flex-col overflow-y-auto rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-lg ${open ? "flex" : "hidden"}`}
      >
        {LANGUAGES.map((l) => {
          const active = lang === l.code;
          return (
            <button
              key={l.code}
              type="button"
              role="menuitemradio"
              aria-checked={active}
              onClick={() => {
                setLang(l.code);
                setOpen(false);
              }}
              className={`flex items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-[11px] leading-tight transition-colors hover:bg-accent hover:text-accent-foreground ${
                active ? "bg-primary/10 font-semibold" : ""
              }`}
            >
              <Flag code={l.code} className="h-2.5 w-3.5" />
              <span className="flex-1 truncate">{l.label}</span>
              <span className="font-mono text-[8px] uppercase text-muted-foreground">
                {COUNTRY[l.code] ?? "gb"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
