import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  FileLock2,
  KeyRound,
  Lock,
  MailWarning,
  PenLine,
  Send,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteNav } from "@/components/layout/SiteNav";
import { EditionMark } from "@/components/layout/EditionMark";
import { LanguagePicker } from "@/components/layout/LanguagePicker";
import { proText } from "@/lib/i18n-professionals";
import { useI18n } from "@/lib/i18n";
import { EuInteroperability } from "@/components/home/EuInteroperability";
import billboardFront from "@/assets/mailcripty-billboard-rooftop.jpg.asset.json";

export const Route = createFileRoute("/home")({
  head: () => ({
    meta: [
      { title: "Email illeggibile a tutti tranne te — MailCripty, cifrata end-to-end" },
      {
        name: "description",
        content:
          "Contratti, fatture e dati fiscali al sicuro: MailCripty cifra le email end-to-end sul tuo dispositivo. Zero tracking, architettura zero-knowledge, conforme GDPR.",
      },
      {
        property: "og:title",
        content: "Email illeggibile a tutti tranne te — MailCripty, cifrata end-to-end",
      },
      {
        property: "og:description",
        content:
          "La tua Email non è un cartellone pubblicitario. Crittografia end-to-end a prova di intercettazione, zero tracking, zero compromessi.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://mailcripty.com/home" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://mailcripty.com/home" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "Potete accedere al contenuto dei messaggi?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "No. MailCripty utilizza cifratura end-to-end. Le chiavi private restano esclusivamente sotto il controllo degli utenti. Di conseguenza, non possiamo tecnicamente accedere né fornire il contenuto dei messaggi, nemmeno su ordine legale.",
              },
            },
            {
              "@type": "Question",
              name: "Quali metadati conservate?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Conserviamo solo i metadati strettamente necessari al funzionamento del servizio (mittente, destinatario, timestamp, indirizzo IP). Su ordine legalmente valido, possiamo fornire esclusivamente questi metadati, poiché sono gli unici dati non cifrati disponibili lato server.",
              },
            },
            {
              "@type": "Question",
              name: "Esistono backdoor o accessi privilegiati?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "No. Non conserviamo alcuna informazione aggiuntiva oltre a quelle indicate. Non esistono backdoor, accessi privilegiati o meccanismi di decifratura lato server.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: HomeLanding,
});

const problems = [
  { icon: MailWarning, k: "1" },
  { icon: FileLock2, k: "2" },
  { icon: AlertTriangle, k: "3" },
];

const comparison = ["r1", "r2", "r3", "r4"];

const network = [
  { icon: Users, k: "1" },
  { icon: PenLine, k: "2" },
  { icon: UserCheck, k: "3" },
];

const steps = [
  { icon: PenLine, k: "1" },
  { icon: KeyRound, k: "2" },
  { icon: Send, k: "3" },
];

function HomeLanding() {
  const { t, lang } = useI18n();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="relative z-50 border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex flex-col gap-2"><Logo size={36} withWordmark tagline /><EditionMark /></div>
          <nav className="flex items-center gap-2">
            <SiteNav />
            <LanguagePicker />
            <Button asChild variant="gold" size="sm">
              <Link to="/">{t("home.nav.create")}</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="grid-lines flex-1">
        {/* Hero */}
        <section className="mx-auto w-full max-w-5xl px-6 pb-16 pt-16 text-center">
          <div className="billboard-container">
            <img
              src={billboardFront.url}
              alt=""
              width={1920}
              height={1072}
              fetchPriority="high"
              className="billboard-bg"
            />
            <h1 className="billboard-text">
              <span className="block">{t("home.hero.h1a")}</span>
              <span className="billboard-highlight block">
                {t("home.hero.h1b")}
                <span className="billboard-word">{t("home.hero.h1b_word")}</span>
                {t("home.hero.h1b_tail")}
              </span>
            </h1>
            <p className="billboard-sub">{t("home.hero.h1c")}</p>
          </div>
          <p className="mx-auto mt-6 max-w-3xl text-lg leading-relaxed text-muted-foreground">
            {t("home.hero.desc")}
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Button asChild variant="gold" size="lg">
              <Link to="/">{t("home.hero.cta1")}</Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link to="/piani">{t("home.hero.cta2")}</Link>
            </Button>
          </div>
          <div className="mt-6 flex justify-center">
            <a
              href="https://play.google.com/store/apps/details?id=com.mailcripty.app"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Get it on Google Play"
              className="transition-opacity hover:opacity-85"
            >
              <img
                src="https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png"
                alt="Get it on Google Play"
                width={646}
                height={250}
                loading="lazy"
                className="h-16 w-auto"
              />
            </a>
          </div>
          <p className="mt-4 flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
            <svg viewBox="0 0 30 20" className="h-5 w-7 shrink-0 rounded-sm" aria-hidden="true">
              <rect width="30" height="20" fill="#003399" />
              {Array.from({ length: 12 }, (_, i) => {
                const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
                const cx = 15 + Math.cos(a) * 6.2;
                const cy = 10 + Math.sin(a) * 6.2;
                const points = Array.from({ length: 10 }, (_, k) => {
                  const r = k % 2 === 0 ? 1.9 : 0.8;
                  const sa = (k / 10) * Math.PI * 2 - Math.PI / 2;
                  return `${(cx + Math.cos(sa) * r).toFixed(2)},${(cy + Math.sin(sa) * r).toFixed(2)}`;
                }).join(" ");
                return <polygon key={i} points={points} fill="#FFCC00" />;
              })}
            </svg>
            {t("home.hero.madeInUE")}
          </p>
          <p className="mt-5 font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
            {t("home.hero.proof")
              .split("\n")
              .map((line, i) => (
                <span key={i} className="block">
                  {line}
                </span>
              ))}
          </p>
        </section>

        {/* Problema */}
        <section className="border-t border-border bg-surface/40">
          <div className="mx-auto w-full max-w-6xl px-6 py-16">
            <h2 className="font-mono text-2xl font-bold tracking-tight sm:text-3xl">
              {t("home.problem.title")}
            </h2>
            <p className="mt-4 max-w-3xl text-muted-foreground">
              {t("home.problem.desc")}
            </p>
            <div className="mt-8 rounded-xl border border-primary/40 bg-primary/5 px-8 py-8">
              <p className="font-mono text-[clamp(24px,4.3vw,48px)] font-bold leading-tight tracking-tight text-foreground">
                {t("home.problem.alert1")}
              </p>
              <p className="mt-3 font-mono text-[clamp(24px,4.3vw,48px)] font-bold leading-tight tracking-tight text-foreground">
                {t("home.problem.alert2a")}
              </p>
              <p className="font-mono text-[clamp(24px,4.3vw,48px)] font-bold leading-tight tracking-tight text-foreground">
                {t("home.problem.alert2b")}
              </p>
              <p className="mt-3 font-mono text-[clamp(24px,4.3vw,48px)] font-bold leading-tight tracking-tight text-primary">
                {t("home.problem.alert3")}
              </p>
              <div className="mt-7">
                <Button asChild variant="gold" size="lg">
                  <Link to="/">{t("home.hero.cta1")}</Link>
                </Button>
              </div>
            </div>
            <div
              role="note"
              className="mt-6 flex gap-4 rounded-xl border border-destructive/50 bg-destructive/10 px-6 py-5"
            >
              <AlertTriangle className="mt-0.5 size-6 shrink-0 text-destructive" aria-hidden />
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-destructive">
                  {t("home.problem.gdprT2")}
                </p>
                <p className="mt-1 font-mono text-xs font-bold uppercase tracking-[0.16em] text-destructive">
                  {t("home.problem.gdprT")}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-foreground">
                  {t("home.problem.gdprD")}
                </p>
                <p className="mt-3 text-sm text-foreground">
                  <Link
                    to="/privacy"
                    className="underline underline-offset-2 hover:opacity-80"
                  >
                    {t("home.problem.gdprPrivacy")}
                  </Link>
                  {" · "}
                  <Link
                    to="/condizioni"
                    className="underline underline-offset-2 hover:opacity-80"
                  >
                    {t("home.problem.gdprTerms")}
                  </Link>
                </p>
                <p className="mt-2 text-sm font-semibold text-foreground">
                  <Link to="/professionisti" className="underline underline-offset-2 hover:opacity-80">
                    {proText(lang).homeLink[0]}
                    <br />
                    {proText(lang).homeLink[1]} →
                  </Link>
                </p>
              </div>
            </div>
            <EuInteroperability lang={lang} />
            <div className="mt-10 grid grid-cols-3 gap-2 sm:gap-5">
              {problems.map((p) => (
                <article
                  key={p.k}
                  className="panel flex min-w-0 flex-col overflow-hidden p-2 sm:aspect-square sm:p-4 lg:p-6"
                >
                  <span className="inline-flex shrink-0 self-start rounded-lg border border-border bg-surface-raised p-1.5 text-destructive sm:p-2">
                    <p.icon className="size-3.5 sm:size-4 lg:size-5" />
                  </span>
                  <h3 className="mt-2 text-[11px] font-semibold leading-snug sm:mt-3 sm:text-xs lg:mt-4 lg:text-base">
                    {t(`home.problem.${p.k}t`)}
                  </h3>
                  <p className="mt-1 text-[10px] leading-snug text-muted-foreground sm:mt-2 sm:text-xs lg:text-sm">
                    {t(`home.problem.${p.k}d`)}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Confronto */}
        <section className="mx-auto w-full max-w-6xl px-6 py-16">
          <h2 className="font-mono text-2xl font-bold tracking-tight sm:text-3xl">
            {t("home.cmp.title")}
          </h2>
          <div className="mt-8 overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="bg-surface-raised">
                <tr>
                  <th className="px-5 py-4 font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    {t("home.cmp.col1")}
                  </th>
                  <th className="px-5 py-4 font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    {t("home.cmp.col2")}
                  </th>
                  <th className="px-5 py-4 font-mono text-xs uppercase tracking-[0.16em] text-primary">
                    MailCripty
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparison.map((row) => (
                  <tr key={row} className="border-t border-border">
                    <td className="px-5 py-4 font-medium">{t(`home.cmp.${row}f`)}</td>
                    <td className="px-5 py-4 text-muted-foreground">{t(`home.cmp.${row}a`)}</td>
                    <td className="px-5 py-4 font-medium text-foreground">
                      <span className="inline-flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                        {t(`home.cmp.${row}b`)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Soluzioni */}
        <section className="border-t border-border bg-surface/40">
          <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 py-16 lg:grid-cols-2">
            <div className="panel p-7">
              <span className="inline-flex rounded-lg border border-border bg-surface-raised p-2 text-primary">
                <Building2 className="size-5" />
              </span>
              <h2 className="mt-4 font-mono text-xl font-bold">{t("home.biz.title")}</h2>
              <ul className="mt-5 space-y-4">
                {["1", "2", "3"].map((k) => (
                  <li key={k}>
                    <p className="font-medium">{t(`home.biz.${k}t`)}</p>
                    <p className="text-sm text-muted-foreground">{t(`home.biz.${k}d`)}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="panel p-7">
              <span className="inline-flex rounded-lg border border-border bg-surface-raised p-2 text-primary">
                <ShieldCheck className="size-5" />
              </span>
              <h2 className="mt-4 font-mono text-xl font-bold">{t("home.priv.title")}</h2>
              <ul className="mt-5 space-y-4">
                {["1", "2", "3"].map((k) => (
                  <li key={k}>
                    <p className="font-medium">{t(`home.priv.${k}t`)}</p>
                    <p className="text-sm text-muted-foreground">{t(`home.priv.${k}d`)}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Rete */}
        <section className="mx-auto w-full max-w-6xl px-6 py-16">
          <h2 className="font-mono text-2xl font-bold tracking-tight sm:text-3xl">
            {t("home.net.title")}
          </h2>
          <p className="mt-4 max-w-3xl text-muted-foreground">
            {t("home.net.desc")}
          </p>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {network.map((n) => (
              <article key={n.k} className="panel p-6">
                <span className="inline-flex rounded-lg border border-border bg-surface-raised p-2 text-primary">
                  <n.icon className="size-5" />
                </span>
                <h3 className="mt-4 font-semibold">{t(`home.net.${n.k}t`)}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{t(`home.net.${n.k}d`)}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Invito alla prova, prima dei tre passaggi */}
        <section className="mx-auto w-full max-w-5xl px-6 pb-16" aria-labelledby="home-security-cta-title">
          <div className="rounded-xl border border-primary/30 bg-surface/60 p-6 text-center sm:p-10">
            <h2 id="home-security-cta-title" className="text-balance font-mono text-2xl font-bold leading-snug sm:text-3xl">
              {t("home.securityCta.title")}
            </h2>
            <p className="mx-auto mt-5 max-w-3xl text-base leading-relaxed text-muted-foreground">
              {t("home.securityCta.description")}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button asChild variant="gold" size="lg" className="h-auto min-h-11 whitespace-normal text-center">
                <Link to="/">{t("home.securityCta.try")}</Link>
              </Button>
              <Button asChild variant="secondary" size="lg" className="h-auto min-h-11 whitespace-normal text-center">
                <Link to="/sicurezza">{t("home.securityCta.learn")}</Link>
              </Button>
            </div>
            <p className="mx-auto mt-5 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              {t("home.securityCta.note")}
            </p>
          </div>
        </section>

        {/* Step */}
        <section className="border-t border-border bg-surface/40">
          <div className="mx-auto w-full max-w-6xl px-6 py-16">
            <h2 className="font-mono text-2xl font-bold tracking-tight sm:text-3xl">
              {t("home.steps.title")}
            </h2>
            <ol className="mt-10 grid gap-5 md:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.k} className="panel p-6">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-3xl font-bold text-primary/40">0{i + 1}</span>
                    <span className="rounded-lg border border-border bg-surface-raised p-2 text-primary">
                      <s.icon className="size-5" />
                    </span>
                  </div>
                  <h3 className="mt-4 font-semibold">{t(`home.steps.${s.k}t`)}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{t(`home.steps.${s.k}d`)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto w-full max-w-4xl px-6 py-16">
          <h2 className="font-mono text-2xl font-bold tracking-tight sm:text-3xl">
            {t("home.faq.title")}
          </h2>
          <div className="mt-8 space-y-4">
            {["1", "2", "3"].map((k) => (
              <article key={k} className="panel p-6">
                <h3 className="font-semibold">{t(`home.faq.q${k}`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {t(`home.faq.a${k}`)}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* CTA finale */}
        <section className="mx-auto w-full max-w-4xl px-6 py-20 text-center">
          <h2 className="text-balance font-mono text-2xl font-bold leading-snug sm:text-3xl">
            {t("home.cta.title")}{" "}
            <a
              href="https://mailcripty.com"
              className="text-gradient underline decoration-2 underline-offset-4 hover:opacity-80"
            >
              mailcripty.com
            </a>
            .
          </h2>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild variant="gold" size="lg">
              <Link to="/">{t("home.cta.b1")}</Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link to="/">{t("home.cta.b2")}</Link>
            </Button>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
            <a href="#confronto" className="hover:text-foreground">
              {t("home.link.whitepaper")}
            </a>
            <span aria-hidden>•</span>
            <a href="#confronto" className="hover:text-foreground">
              {t("home.link.audit")}
            </a>
            <span aria-hidden>•</span>
            <Link to="/gdpr" className="hover:text-foreground">
              {t("home.link.gdpr")}
            </Link>
            <span aria-hidden>•</span>
            <Link to="/eula" className="hover:text-foreground">
              {t("home.link.terms")}
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
