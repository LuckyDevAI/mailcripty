import { SeoFaq, DESKTOP_FAQ } from "@/components/seo/SeoFaq";
import { createFileRoute } from "@tanstack/react-router";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteNav } from "@/components/layout/SiteNav";
import { DesktopDownloads } from "@/components/desktop/DesktopDownloads";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/desktop")({
  head: () => ({
    meta: [
      { title: "App desktop MAILCRIPTY — Windows, macOS, Linux" },
      {
        name: "description",
        content:
          "Scarica MAILCRIPTY per Windows, macOS e Linux: posta cifrata end-to-end fuori dal browser, senza tracciamento.",
      },
      { property: "og:title", content: "App desktop MAILCRIPTY — Windows, macOS, Linux" },
      {
        property: "og:description",
        content: "Client desktop MAILCRIPTY con cifratura end-to-end e chiavi locali.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://mailcripty.com/desktop" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://mailcripty.com/desktop" }],
  }),
  component: DesktopPage,
});

function DesktopPage() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Logo size={36} withWordmark tagline />
          <SiteNav />
        </div>
      </header>
      <main className="grid-lines flex-1 py-10">
        <h1 className="mx-auto w-full max-w-6xl px-6 pb-6 font-mono text-3xl font-bold tracking-tight">
          {t("desktop.kicker")}
        </h1>
        <DesktopDownloads />
        <SeoFaq items={DESKTOP_FAQ} />
      </main>
      <SiteFooter />
    </div>
  );
}
