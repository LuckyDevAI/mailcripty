import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { LanguagePicker } from "@/components/layout/LanguagePicker";
import { useI18n } from "@/lib/i18n";
import { LEGAL_TRANSLATIONS } from "@/lib/legal-translations";

export function LegalPage({
  eyebrow,
  title,
  intro,
  updated = "30 agosto 2026",
  pageKey,
  children,
}: {
  pageKey?: string;
  eyebrow: string;
  title: string;
  intro: string;
  updated?: string;
  children: ReactNode;
}) {
  const { lang } = useI18n();
  const code = lang === "en-US" ? "en" : lang;
  const translated = pageKey && code !== "it" ? LEGAL_TRANSLATIONS[pageKey]?.[code] : undefined;
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/">
            <Logo size={36} withWordmark tagline />
          </Link>
          <div className="flex items-center gap-4">
          <LanguagePicker />
          <Link
            to="/"
            className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
          >
            {code === "it" ? "Torna al sito" : code === "en" ? "Back to site" : "←"}
          </Link>
          </div>
        </div>
      </header>

      {translated ? (
        <main
          lang={code}
          className="mx-auto w-full max-w-3xl flex-1 px-6 py-14"
          dangerouslySetInnerHTML={{ __html: translated }}
        />
      ) : (
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-14">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-semibold">{title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{intro}</p>
        <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          Ultimo aggiornamento: {updated}
        </p>

        <div className="mt-10 space-y-8">{children}</div>
      </main>
      )}

      <SiteFooter />
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">
        {children}
      </div>
    </section>
  );
}
