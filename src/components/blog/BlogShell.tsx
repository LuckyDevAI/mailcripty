import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";

export function BlogShell({ children, lang = "it" }: { children: ReactNode; lang?: "it" | "en" }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/">
            <Logo size={36} withWordmark tagline />
          </Link>
          <div className="flex items-center gap-4 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            <Link to="/blog" className="hover:text-foreground">Blog</Link>
            <Link to="/" className="hover:text-foreground">Torna al sito</Link>
          </div>
        </div>
      </header>
      <main lang={lang} className="mx-auto w-full max-w-3xl flex-1 px-6 py-14">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
