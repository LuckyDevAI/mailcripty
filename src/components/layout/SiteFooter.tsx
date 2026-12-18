import { aiActUrl, eurLexLanguage } from "@/lib/languages";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, GraduationCap, Network, ChevronUp, KeyRound, LifeBuoy, Lock, MonitorDown, ServerOff, ShieldCheck, Sparkles, Globe } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { SupportChat, SUPPORT_CHAT_EVENT } from "@/components/support/SupportChat";
import { useI18n } from "@/lib/i18n";
import { proText } from "@/lib/i18n-professionals";
import winAsset from "@/assets/desktop-win.zip.asset.json";
import macAsset from "@/assets/desktop-mac.zip.asset.json";
import linuxAsset from "@/assets/desktop-linux.tar.gz.asset.json";
import { CookieSettingsButton } from "@/components/privacy/CookieConsent";

const START_YEAR = 2025;

export function SiteFooter() {
  const { t, lang } = useI18n();
  const aiActLanguage = eurLexLanguage(lang);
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
      items: ["AES-256-GCM", "RSA-OAEP 2048", "Argon2id · 64 MiB", t("footer.s4")],
    },
    {
      title: t("footer.plans"),
      items: [t("footer.pl1"), t("footer.pl2"), t("footer.pl3")],
      to: "/piani",
    },
  ];

  const productLinks = [
    { to: "/piani", label: t("footer.pricing"), icon: Sparkles },
    { to: "/desktop", label: t("footer.desktopApp"), icon: MonitorDown },
    { to: "/interoperabilita", label: "Interoperabilità", icon: Network },
    { to: "/tutorial", label: "Tutorial", icon: GraduationCap },
  ] as const;

  const securityLinks = [
    { to: "/trasparenza", label: t("footer.transparency") },
    { to: "/sicurezza", label: t("footer.securityAudit") },
    { to: "/codice", label: t("footer.cryptoCode") },
    { to: "/bug-bounty", label: "Bug bounty" },
    { to: "/warrant-canary", label: "Warrant Canary" },
  ] as const;

  const legalLinks = [
    { to: "/condizioni", label: t("footer.conditions") },
    { to: "/privacy", label: t("footer.privacy") },
    { to: "/eula", label: "EULA" },
    { to: "/gdpr", label: t("footer.gdpr") },
    { to: "/cookie", label: t("footer.cookie") },
  ] as const;

  const linkClass = "block text-sm leading-relaxed text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline";
  const headingClass = "text-sm font-semibold leading-relaxed text-foreground";

  return (
    <>
      <SupportChat />
      <footer className="border-t border-border bg-surface/60">
        <div className="mx-auto w-full max-w-6xl px-6 py-6">
          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-4">
            <p className="shrink-0 font-mono text-xs leading-relaxed text-muted-foreground">
              MAILCRIPTY
              <br />
              © {START_YEAR}-{endYear}
              <br />
              {t("footer.rights")}
            </p>
            <div className="flex min-w-0 items-center gap-4">
              <Logo size={36} withWordmark tagline />
              <button
                type="button"
                onClick={() => setOpen((value) => !value)}
                aria-expanded={open}
                aria-controls="site-footer-menu"
                aria-label={open ? "Chiudi menu" : "Apri menu"}
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface-raised text-muted-foreground transition-colors hover:text-foreground"
              >
                {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
              </button>
            </div>
          </div>

          {open ? (
            <div id="site-footer-menu" className="mt-8 space-y-8">
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                    {t("footer.desc")}
                  </p>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {[
                      { icon: ShieldCheck, label: "E2EE" },
                      { icon: ServerOff, label: "Zero-knowledge" },
                      { icon: KeyRound, label: t("footer.localKeys") },
                    ].map((badge) => (
                      <li
                        key={badge.label}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-raised px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground"
                      >
                        <badge.icon className="size-3 text-primary" /> {badge.label}
                      </li>
                    ))}
                  </ul>
                </div>

                {columns.map((column) => (
                  <div key={column.title}>
                    <h3 className={headingClass}>
                      {column.to ? (
                        <Link to={column.to} className="transition-colors hover:text-primary">
                          {column.title}
                        </Link>
                      ) : (
                        column.title
                      )}
                    </h3>
                    <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
                      {column.items.map((item) => (
                        <li key={item}>
                          {column.to ? (
                            <Link to={column.to} className="transition-colors hover:text-foreground">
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
              </div>

              <nav
                aria-label={t("footer.legal")}
                className="grid gap-x-6 gap-y-8 border-t border-border pt-8 sm:grid-cols-2 lg:grid-cols-5"
              >
                <section>
                  <h3 className={headingClass}>{t("footer.product")} & {t("footer.plans")}</h3>
                  <ul className="mt-4 space-y-2.5">
                    {productLinks.map((item) => (
                      <li key={item.to}>
                        <Link to={item.to} className={`${linkClass} inline-flex items-center gap-2`}>
                          <item.icon className="size-4 shrink-0" /> {item.label}
                        </Link>
                      </li>
                    ))}
                    {platformLinks.map((platform) => (
                      <li key={platform.label}>
                        {platform.href === "/" ? (
                          <Link to="/" className={linkClass}>{platform.label}</Link>
                        ) : (
                          <a href={platform.href} download className={linkClass}>{platform.label}</a>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>

                <section>
                  <h3 className={headingClass}>{t("footer.security")} & {t("footer.transparency")}</h3>
                  <ul className="mt-4 space-y-2.5">
                    {securityLinks.map((item) => (
                      <li key={item.to}>
                        <Link to={item.to} className={linkClass}>{item.label}</Link>
                      </li>
                    ))}
                  </ul>
                </section>

                <section>
                  <h3 className={headingClass}>{t("footer.legal")} & {t("footer.gdpr")}</h3>
                  <ul className="mt-4 space-y-2.5">
                    {legalLinks.map((item) => (
                      <li key={item.to}>
                        <Link to={item.to} className={linkClass}>{item.label}</Link>
                      </li>
                    ))}
                    <li>
                      <a
                        href={aiActUrl(lang)}
                        hrefLang={aiActLanguage.toLowerCase()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={linkClass}
                      >
                        Ai European Act
                      </a>
                    </li>
                    <li><CookieSettingsButton compact /></li>
                  </ul>
                </section>

                <section>
                  <h3 className={headingClass}>{proText(lang).footer} & Blog</h3>
                  <ul className="mt-4 space-y-2.5">
                    <li><Link to="/professionisti" className={linkClass}>{proText(lang).footer}</Link></li>
                    <li><Link to="/blog" className={linkClass}>Blog</Link></li>
                  </ul>
                </section>

                <section>
                  <h3 className={headingClass}>{t("support.title")} & {t("contact.nav")}</h3>
                  <ul className="mt-4 space-y-2.5">
                    <li><Link to="/contatti" className={linkClass}>{t("contact.nav")}</Link></li>
                    <li>
                      <button
                        type="button"
                        onClick={() => window.dispatchEvent(new Event(SUPPORT_CHAT_EVENT))}
                        className={`${linkClass} inline-flex items-center gap-2 text-left`}
                      >
                        <LifeBuoy className="size-4 shrink-0" /> {t("support.title")}
                      </button>
                    </li>
                    <li>
                      <Link to="/" className={`${linkClass} inline-flex items-center gap-2`}>
                        <Lock className="size-4 shrink-0" /> {t("nav.signin")}
                      </Link>
                    </li>
                  </ul>
                </section>
              </nav>

              <div className="flex items-start gap-2 border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground">
                <Globe className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <span>{t("footer.euInfra")}</span>
              </div>
            </div>
          ) : null}
        </div>
      </footer>
    </>
  );
}
