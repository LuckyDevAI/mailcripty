import { createFileRoute, Link } from "@tanstack/react-router";
import { Logo } from "@/components/brand/Logo";
import { LanguagePicker } from "@/components/layout/LanguagePicker";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { TutorialDeck } from "@/components/tutorial/Tutorial";
import { useI18n } from "@/lib/i18n";
import { tutorialText } from "@/lib/i18n-tutorial";

const copy = tutorialText("it");
const URL = "https://mailcripty.com/tutorial";

export const Route = createFileRoute("/tutorial")({
  head: () => ({
    meta: [
      { title: copy.metaTitle },
      { name: "description", content: copy.metaDesc },
      { property: "og:title", content: copy.metaTitle },
      { property: "og:description", content: copy.metaDesc },
      { property: "og:type", content: "article" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "HowTo",
          name: copy.metaTitle,
          description: copy.metaDesc,
          inLanguage: "it",
          url: URL,
          step: copy.pages.map((page, i) => ({ "@type": "HowToStep", position: i + 1, name: page.title, text: `${page.text} ${page.points.join(". ")}.` })),
        }),
      },
    ],
  }),
  component: TutorialPage,
});

function TutorialPage() {
  const { lang } = useI18n();
  const text = tutorialText(lang);
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-3 px-5 py-5">
        <Link to="/" aria-label="MailCripty"><Logo size={34} withWordmark /></Link>
        <LanguagePicker />
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 pb-12">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Tutorial</p>
        <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">{text.heading}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{text.intro}</p>
        <section className="mt-6 rounded-lg border border-border bg-surface/60 p-5 sm:p-6">
          <TutorialDeck />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
