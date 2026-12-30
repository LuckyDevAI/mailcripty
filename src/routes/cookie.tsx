import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/layout/LegalPage";
import { CookieSettingsButton } from "@/components/privacy/CookieConsent";
import { useI18n } from "@/lib/i18n";
import { startupText } from "@/lib/i18n-startup";

export const Route = createFileRoute("/cookie")({
  head: () => ({
    meta: [
      { title: "Cookie e privacy — MAILCRIPTY" },
      { name: "description", content: "Cookie necessari, preferenze locali e statistiche senza cookie di MailCripty, con scelte modificabili." },
      { property: "og:title", content: "Cookie e privacy — MAILCRIPTY" },
      { property: "og:description", content: "Solo strumenti necessari e statistiche controllabili: non raccogliamo dati da rivendere." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://mailcripty.com/cookie" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://mailcripty.com/cookie" }],
  }),
  component: CookiePage,
});

function CookiePage() {
  const { lang } = useI18n();
  const s = (key: Parameters<typeof startupText>[1]) => startupText(lang, key);
  return (
    <LegalPage eyebrow="Privacy" title={s("policyTitle")} intro={s("policyIntro")} updated="14 novembre 2026">
      <LegalSection title={s("storageTitle")}><p>{s("storageInfo")}</p></LegalSection>
      <LegalSection title={s("statsTitle")}><p>{s("statsInfo")}</p></LegalSection>
      <LegalSection title={s("choicesTitle")}><p>{s("choicesInfo")}</p><CookieSettingsButton /></LegalSection>
    </LegalPage>
  );
}
