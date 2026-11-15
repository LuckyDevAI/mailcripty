import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";
import { LegalPage, LegalSection } from "@/components/layout/LegalPage";
import { useI18n } from "@/lib/i18n";
import { proText } from "@/lib/i18n-professionals";

const TITLE = "Email cifrata per Studi Professionali e Società — MailCripty";
const DESC =
  "Email end-to-end per avvocati, medici e professionisti: avviso GDPR Art. 9, 10, 25, 32, link protetti OTP verso Gmail, confronto con la PEC e dominio dello studio. Made in UE.";
const URL = "https://mailcripty.com/professionisti";

export const Route = createFileRoute("/professionisti")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Service",
          name: "MailCripty per Studi Professionali e Società",
          description: DESC,
          url: URL,
          areaServed: "EU",
          provider: { "@type": "Organization", name: "MailCripty", url: "https://mailcripty.com" },
        }),
      },
    ],
  }),
  component: ProfessionalsPage,
});

function ProfessionalsPage() {
  const { lang, t } = useI18n();
  const p = proText(lang);
  return (
    <LegalPage eyebrow={p.eyebrow} title={p.title} intro={p.intro} updated="18/10/2026">
      <div className="flex flex-wrap gap-2">
        {p.badges.map((b) => (
          <span
            key={b}
            className="rounded-full border border-border bg-surface-raised px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-foreground"
          >
            {b}
          </span>
        ))}
      </div>

      <div role="note" className="flex gap-4 rounded-xl border border-destructive/50 bg-destructive/10 px-6 py-5">
        <AlertTriangle className="mt-0.5 size-6 shrink-0 text-destructive" aria-hidden />
        <div className="min-w-0">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-destructive">
            {t("home.problem.gdprT2")}
          </p>
          <p className="mt-2 font-mono text-xs font-bold uppercase tracking-[0.16em] text-destructive">{p.gdprT}</p>
          <p className="mt-2 text-sm leading-relaxed text-foreground">{t("home.problem.gdprD")}</p>
          <p className="mt-3 text-sm text-foreground">
            <Link to="/privacy" className="underline underline-offset-2 hover:opacity-80">
              {t("home.problem.gdprPrivacy")}
            </Link>
            {" · "}
            <Link to="/condizioni" className="underline underline-offset-2 hover:opacity-80">
              {t("home.problem.gdprTerms")}
            </Link>
          </p>
        </div>
      </div>

      <LegalSection title={p.otpT}>
        <ul className="list-disc space-y-2 pl-5">
          {p.otp.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </LegalSection>

      <LegalSection title={p.pecT}>
        <p>{p.pecIntro}</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border text-foreground">
                {p.pecHead.map((h) => (
                  <th key={h} className="py-2 pr-4 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {p.pecRows.map((r) => (
                <tr key={r[0]} className="border-b border-border/60">
                  <td className="py-2 pr-4 text-foreground">{r[0]}</td>
                  <td className="py-2 pr-4">{r[1]}</td>
                  <td className="py-2 pr-4 text-primary">{r[2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-foreground">{p.pecNote}</p>
      </LegalSection>

      <LegalSection title={p.domT}>
        <ul className="list-disc space-y-2 pl-5">
          {p.domD.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </LegalSection>

      <LegalSection title={p.ctaT}>
        <p>{p.ctaD}</p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link to="/piani" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90">
            {p.ctaPlans}
          </Link>
          <Link to="/contatti" className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface-raised">
            {p.ctaContact}
          </Link>
        </div>
      </LegalSection>
    </LegalPage>
  );
}
