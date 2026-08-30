import { LANGUAGES, useI18n } from "@/lib/i18n";

/** Selettore lingua: riconosce la lingua di sistema al primo avvio. */
export function LanguagePicker({ className = "" }: { className?: string }) {
  const { lang, setLang } = useI18n();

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
