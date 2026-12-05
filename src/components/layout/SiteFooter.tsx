import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, GraduationCap, Network, ChevronUp, KeyRound, LifeBuoy, Lock, Mail, MonitorDown, ServerOff, ShieldCheck, Sparkles, Globe } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { SupportChat, SUPPORT_CHAT_EVENT } from "@/components/support/SupportChat";
import { useI18n } from "@/lib/i18n";
import { proText } from "@/lib/i18n-professionals";
import winAsset from "@/assets/desktop-win.zip.asset.json";
import macAsset from "@/assets/desktop-mac.zip.asset.json";
import linuxAsset from "@/assets/desktop-linux.tar.gz.asset.json";
import { EditionMark } from "@/components/layout/EditionMark";
import { CookieSettingsButton } from "@/components/privacy/CookieConsent";

const START_YEAR = 2025;

export function SiteFooter() {
  const { t, lang } = useI18n();
  const aiActLanguage = ["it", "es", "fr", "pt", "de"].includes(lang)
    ? lang.toUpperCase()
    : "EN";
  const [open, setOpen] = useState(false);
  const currentYear = new Date().getFullYear();
  const endYear = Math.max(currentYear + 4, 2030);

  const platformLinks = [
    { label: t("footer.web"), href: "/" },
    { label: "Windows", href: winAsset.url },
    { label: "macOS", href: macAsset.url },
    { label: "Linux", href: linuxAsset.url },
  ];

  const columns: { title: string; items: string[]; to?: "/piani" }[] = [
    {
      title: t("footer.product"),
      items: [t("footer.p1"), t("footer.p2"), t("footer.p3"), t("footer.p4")],
    },
    {
      title: t("footer.security"),
      items: ["AES-256-GCM", "RSA-OAEP 2048", "PBKDF2 · 250k", t("footer.s4")],
    },
    {
      title: t("footer.plans"),
      items: [t("footer.pl1"), t("footer.pl2"), t("footer.pl3")],
      to: "/piani",
    },
  ];

  const legalLinks = [
    { to: "/piani", label: t("footer.plans") },
    { to: "/desktop", label: "Desktop" },
    { to: "/condizioni", label: t("footer.conditions") },
    { to: "/privacy", label: t("footer.privacy") },
    { to: "/eula", label: "EULA" },
    { to: "/gdpr", label: t("footer.gdpr") },
    { to: "/cookie", label: t("footer.cookie") },
    { to: "/professionisti", label: proText(lang).footer },
    { to: "/blog", label: "Blog" },
    { to: "/trasparenza", label: t("footer.transparency") },
    { to: "/sicurezza", label: t("footer.securityAudit") },
    { to: "/codice", label: t("footer.cryptoCode") },
    { to: "/bug-bounty", label: "Bug bounty" },
    { to: "/warrant-canary", label: "Warrant Canary" },
    { to: "/contatti", label: t("contact.nav") },
  ] as const;


  return (
    <>
    <SupportChat />
    <footer className="border-t border-border bg-surface/60">
      <div className="mx-auto w-full max-w-6xl px-6 py-6">
        <div className="flex flex-wrap items-center gap-4">
          <p className="font-mono text-xs leading-relaxed text-muted-foreground">
            MAILCRIPTY
            <br />
            © {START_YEAR}-{endYear}
            <br />
            {t("footer.rights")}
          </p>
          <div className="flex flex-col gap-2"><Logo size={36} withWordmark tagline /><EditionMark /></div>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Chiudi menu" : "Apri menu"}
            className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-surface-raised text-muted-foreground transition-colors hover:text-foreground"
          >
            {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
          </button>
        </div>

        {open ? (
        <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
          <div>
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              {t("footer.desc")}
            </p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {[
                { icon: ShieldCheck, label: "E2EE" },
                { icon: ServerOff, label: "Zero-knowledge" },
                { icon: KeyRound, label: t("footer.localKeys") },
              ].map((b) => (
                <li
                  key={b.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-raised px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground"
                >
                  <b.icon className="size-3 text-primary" /> {b.label}
                </li>
              ))}
            </ul>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-foreground">
                {col.to ? (
                  <Link to={col.to} className="transition-colors hover:text-primary">
                    {col.title}
                  </Link>
                ) : (
                  col.title
                )}
              </h3>
              <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                {col.items.map((item) => (
                  <li key={item}>
                    {col.to ? (
                      <Link to={col.to} className="transition-colors hover:text-foreground">
                        {item}
                      </Link>
                    ) : (
                      item
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-foreground">
              {t("footer.platforms")}
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              {platformLinks.map((p) =>
                p.href === "/" ? (
                  <li key={p.label}>
                    <Link to="/" className="transition-colors hover:text-foreground">
                      {p.label}
                    </Link>
                  </li>
                ) : (
                  <li key={p.label}>
                    <a
                      href={p.href}
                      download
                      className="transition-colors hover:text-foreground"
                    >
                      {p.label}
                    </a>
                  </li>
                ),
              )}
            </ul>
          </div>

        </div>
        ) : null}

        <div className="mt-4 flex flex-col gap-4 border-t border-border pt-4 text-xs text-muted-foreground md:flex-row md:items-center md:justify-end">
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="mailto:info@mailcripty.com"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <Mail className="size-4" /> info@mailcripty.com
            </a>
            <Link to="/interoperabilita" className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
              <Network className="size-4" /> Interoperabilità
            </Link>
            <Link to="/tutorial" className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
              <GraduationCap className="size-4" /> Tutorial
            </Link>
            <Link to="/piani" className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
              <Sparkles className="size-4" /> {t("footer.pricing")}
            </Link>
            <Link
              to="/desktop"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <MonitorDown className="size-4" /> {t("footer.desktopApp")}
            </Link>

            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(SUPPORT_CHAT_EVENT))}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <LifeBuoy className="size-4" /> {t("support.title")}
            </button>
            <Link to="/" className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
              <Lock className="size-4" /> {t("nav.signin")}
            </Link>
          </div>
        </div>

        {/* Riga infrastruttura europea: sempre visibile */}
        <div className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
          <Globe className="mt-0.5 size-3.5 shrink-0 text-primary" />
          <span>{t("footer.euInfra")}</span>
        </div>

        {/* Collegamenti legali su due righe, con interruzione dopo Blog. */}
        <div className="mt-3 flex items-start gap-3 text-[11px] text-muted-foreground">
          <span className="shrink-0 font-mono text-[10px] leading-relaxed uppercase tracking-[0.18em] text-foreground/70">
            {t("footer.legal")}
          </span>
          <nav
            aria-label={t("footer.legal")}
            className="grid min-w-0 flex-1 gap-2"
          >
            <div className="flex min-w-0 items-center gap-2.5 overflow-x-auto whitespace-nowrap pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {legalLinks.slice(0, legalLinks.findIndex((l) => l.to === "/blog") + 1).map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="shrink-0 underline-offset-2 transition-colors hover:text-foreground hover:underline"
              >
                {l.label}
              </Link>
            ))}
            </div>
            <div className="flex min-w-0 items-center gap-2.5 overflow-x-auto whitespace-nowrap pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {legalLinks.slice(legalLinks.findIndex((l) => l.to === "/blog") + 1).map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="shrink-0 underline-offset-2 transition-colors hover:text-foreground hover:underline"
              >
                {l.label}
              </Link>
            ))}
            <a
              href={`https://eur-lex.europa.eu/legal-content/${aiActLanguage}/TXT/?uri=CELEX:32024R1689`}
              hrefLang={aiActLanguage.toLowerCase()}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 underline-offset-2 transition-colors hover:text-foreground hover:underline"
            >
              Ai European Act
            </a>
            <CookieSettingsButton compact />
            </div>
          </nav>
        </div>
      </div>
    </footer>
    </>
  );
}
