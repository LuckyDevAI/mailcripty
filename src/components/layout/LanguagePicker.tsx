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

/** Selettore lingua: riconosce la lingua di sistema al primo avvio. */
export function LanguagePicker({ className = "" }: { className?: string }) {
  const { lang, setLang } = useI18n();

  return (
    <div className={`flex flex-wrap items-center gap-1 ${className}`} role="group" aria-label="Lingua">
      {LANGUAGES.map((l) => {
        const active = lang === l.code;
        const cc = COUNTRY[l.code] ?? "gb";
        return (
          <button
            key={l.code}
            type="button"
            onClick={() => setLang(l.code)}
            title={l.label}
            aria-label={l.label}
            aria-pressed={active}
            className={`flex flex-col items-center gap-0.5 rounded-md border px-1.5 py-1 transition-colors ${
              active
                ? "border-primary bg-primary/10"
                : "border-transparent opacity-60 hover:border-border hover:opacity-100"
            }`}
          >
            <img
              src={`https://flagcdn.com/w40/${cc}.png`}
              alt=""
              aria-hidden
              loading="lazy"
              width={20}
              height={10}
              className="h-[10px] w-[20px] rounded-[2px] object-cover"
            />
            <span className="font-mono text-[15px] uppercase leading-none tracking-[0.08em]">
              {cc}
            </span>
          </button>
        );
      })}
    </div>
  );
}
