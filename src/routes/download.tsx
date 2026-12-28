import { createFileRoute, Link } from "@tanstack/react-router";
import { Apple, Download, ExternalLink, Monitor, ShieldCheck, Terminal } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteNav } from "@/components/layout/SiteNav";
import { useI18n } from "@/lib/i18n";

const RELEASES_URL = "https://github.com/LuckyDevAI/mailcripty/releases";
const CANONICAL_URL = "https://mailcripty.com/download";
const TITLE = "Download MailCripty — Windows, macOS, Linux";
const DESC =
  "Scarica MailCripty per Windows, macOS e Linux dalla pagina GitHub Releases: pacchetti compilati automaticamente, impronte SHA-256 e cifratura end-to-end.";

export const Route = createFileRoute("/download")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: CANONICAL_URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: CANONICAL_URL }],
  }),
  component: DownloadPage,
});

function DownloadPage() {
  const { t } = useI18n();

  const platforms = [
    { name: "Windows", icon: Monitor, detail: t("download.win") },
    { name: "macOS", icon: Apple, detail: t("download.mac") },
    { name: "Linux", icon: Terminal, detail: t("download.linux") },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Logo size={36} withWordmark tagline />
          <SiteNav />
        </div>
      </header>

      <main className="grid-lines flex-1 py-10">
        <section className="mx-auto w-full max-w-6xl px-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            {t("download.kicker")}
          </p>
          <h1 className="mt-2 max-w-3xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
            {t("download.title")}
          </h1>
          <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
            {t("download.desc")}
          </p>

          <a
            href={RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-xl border border-primary bg-primary px-5 py-3 font-mono text-sm font-semibold uppercase tracking-[0.12em] text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Download className="size-4" />
            {t("download.cta")}
            <ExternalLink className="size-3.5" />
          </a>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {platforms.map((platform) => (
              <a
                key={platform.name}
                href={RELEASES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group rounded-xl border border-border bg-surface-raised p-4 transition-colors hover:border-primary"
              >
                <span className="inline-flex shrink-0 rounded-lg border border-border bg-surface p-1.5 text-primary">
                  <platform.icon className="size-4" />
                </span>
                <p className="mt-2.5 font-mono text-sm font-semibold leading-tight">{platform.name}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{platform.detail}</p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-primary">
                  <Download className="size-3" /> {t("download.open")}
                </p>
              </a>
            ))}
          </div>

          <div className="panel mt-8 p-4">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              <ShieldCheck className="size-3 text-primary" />
              {t("download.verifyTitle")}
            </p>
            <p className="mt-2 max-w-2xl text-pretty text-xs leading-relaxed text-muted-foreground">
              {t("download.verifyDesc")}
            </p>
            <p className="mt-2 max-w-2xl text-pretty text-[11px] leading-relaxed text-muted-foreground">
              {t("download.note")}
            </p>
            <Link
              to="/desktop"
              className="mt-3 inline-flex items-center gap-1.5 text-xs text-primary underline-offset-4 hover:underline"
            >
              {t("download.desktopPage")}
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
