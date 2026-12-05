import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Languages, Search } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { LANGUAGE_CATALOG, LANGUAGE_GROUPS } from "@/lib/languages";

function Flag({ code, className = "h-3 w-5" }: { code: string; className?: string }) {
  const country = LANGUAGE_CATALOG.find((l) => l.code === code)?.country;
  if (code === "eo") {
    // Bandiera dell'Esperanto: campo verde, riquadro bianco con stella verde.
    return (
      <svg viewBox="0 0 30 20" aria-hidden className={`${className} rounded-[2px]`}>
        <rect width="30" height="20" fill="#009900" />
        <rect width="10" height="10" fill="#ffffff" />
        <path d="M5 1.6l1 3h3.1L6.6 6.5l1 3L5 7.6 2.4 9.5l1-3L.9 4.6H4z" fill="#009900" />
      </svg>
    );
  }
  if (!country) {
    // Klingon: nessuna bandiera nazionale, emblema stilizzato a tre punte.
    return (
      <svg viewBox="0 0 30 20" aria-hidden className={`${className} rounded-[2px]`}>
        <rect width="30" height="20" fill="#7a0f0f" />
        <path d="M15 2l2.2 8.5L26 16l-9.2-2.2L15 18l-1.8-4.2L4 16l8.8-5.5z" fill="#f2c230" />
      </svg>
    );
  }
  return (
    <img
      src={`https://flagcdn.com/w40/${country}.png`}
      alt=""
      aria-hidden
      loading="lazy"
      width={20}
      height={12}
      className={`${className} rounded-[2px] object-cover`}
    />
  );
}

/** Selettore lingua a tendina, per aree geografiche e con ricerca. */
export function LanguagePicker({ className = "" }: { className?: string }) {
  const { lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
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

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LANGUAGE_GROUPS.map((group) => ({
      ...group,
      items: LANGUAGE_CATALOG.filter(
        (l) => l.group === group.id && (!q || l.label.toLowerCase().includes(q) || l.code.toLowerCase().includes(q)),
      ),
    })).filter((group) => group.items.length > 0);
  }, [query]);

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
        dir="ltr"
        className={`absolute right-0 top-full z-50 mt-2 max-h-80 w-56 flex-col overflow-y-auto rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-lg ${open ? "flex" : "hidden"}`}
      >
        <label className="sticky top-0 z-10 mb-1 flex items-center gap-1.5 rounded-md border border-border bg-popover px-1.5 py-1">
          <Search className="size-3 shrink-0 text-muted-foreground" />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search…"
            aria-label="Search language"
            className="w-full bg-transparent text-[11px] outline-none placeholder:text-muted-foreground"
          />
        </label>
        {groups.map((group) => (
          <div key={group.id} role="group" aria-label={group.label} className="flex flex-col">
            <span className="px-1.5 pb-0.5 pt-1.5 font-mono text-[8px] uppercase tracking-[0.18em] text-muted-foreground">
              {group.label}
            </span>
            {group.items.map((l) => {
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
                    setQuery("");
                  }}
                  className={`flex items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-[11px] leading-tight transition-colors hover:bg-accent hover:text-accent-foreground ${
                    active ? "bg-primary/10 font-semibold" : ""
                  }`}
                >
                  <Flag code={l.code} className="h-2.5 w-3.5" />
                  <span className="flex-1 truncate">{l.label}</span>
                  <span className="font-mono text-[8px] uppercase text-muted-foreground">{l.code}</span>
                </button>
              );
            })}
          </div>
        ))}
        {groups.length === 0 && <span className="px-1.5 py-2 text-[11px] text-muted-foreground">—</span>}
      </div>
    </div>
  );
}
