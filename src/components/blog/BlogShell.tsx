import { Link } from "@tanstack/react-router";
import { Download, Newspaper, Tag } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { LanguagePicker } from "@/components/layout/LanguagePicker";
import { blogChrome } from "@/lib/blog/chrome";
import { toBlogLang, toSiteLang } from "@/lib/blog-languages";
import type { LangCode } from "@/lib/languages";

export function BlogShell({
  children,
  lang = "it",
  dir = "ltr",
  onLanguageChange,
}: {
  children: ReactNode;
  lang?: string;
  dir?: "ltr" | "rtl";
  onLanguageChange?: (lang: LangCode) => void;
}) {
  const t = blogChrome(lang);
  return (
    <div className="flex min-h-screen flex-col" dir={dir}>
      <header className="border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-4 px-6 py-4 lg:flex-row lg:items-center">
          <Link to="/">
            <Logo size={36} withWordmark tagline />
          </Link>
          <div className="flex max-w-full flex-wrap items-center gap-4 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            <LanguagePicker value={toSiteLang(toBlogLang(lang))} onChange={(next) => onLanguageChange?.(next)} className="normal-case tracking-normal [&>div]:left-0 [&>div]:right-auto" />
            <Link to="/piani" className="inline-flex items-center gap-1.5 hover:text-foreground"><Tag className="size-3.5" />{t.pricing}</Link>
            <Link to="/desktop" className="inline-flex items-center gap-1.5 hover:text-foreground">
              <Download className="size-3.5" />
              Download
            </Link>
            <Link to="/blog" search={{ lang }} className="inline-flex items-center gap-1.5 hover:text-foreground"><Newspaper className="size-3.5" />Blog</Link>
            <Link to="/" className="hidden hover:text-foreground sm:inline">{t.backToSite}</Link>
          </div>
        </div>
      </header>
      <main lang={lang} dir={dir} className="mx-auto w-full max-w-3xl flex-1 px-6 py-14">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
