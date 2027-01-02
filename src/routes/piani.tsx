import { SeoFaq, PLANS_FAQ } from "@/components/seo/SeoFaq";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteNav } from "@/components/layout/SiteNav";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";
import { PLAN_LIST, type PlanDef } from "@/lib/plans";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { usePaddleCheckout } from "@/hooks/usePaddleCheckout";
import { isDesktopApp, isIOSApp, isMobileApp, openPlansInBrowser } from "@/lib/platform";
import { iosOfferText } from "@/lib/ios-pricing";
import { SUPPORT_CHAT_EVENT } from "@/components/support/SupportChat";
import { billingCheckoutFields } from "@/components/billing/billing-data";
import { BillingDetailsDialog, type BillingData } from "@/components/billing/BillingDetailsDialog";
import { useSiteEdition } from "@/lib/site-edition-context";



export const Route = createFileRoute("/piani")({
  head: () => ({
    meta: [
      { title: "Piani e prezzi — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Prova gratuita di 30 giorni (10 GB), poi Top 15 GB a 19,90 €/anno o Pro 40 GB a 39,70 €/anno salvo disdetta; Enterprise su richiesta oltre 100 utenti, con sconti a volume.",
      },
      { property: "og:title", content: "Piani e prezzi — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Prova gratuita di 30 giorni con 10 GB, Top 15 GB a 19,90 €/anno, Pro 40 GB a 39,70 €/anno, Enterprise su richiesta.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://mailcripty.com/piani" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://mailcripty.com/piani" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Product",
          name: "MAILCRIPTY",
          description: "Posta elettronica cifrata end-to-end con architettura zero-knowledge.",
          brand: { "@type": "Brand", name: "MAILCRIPTY" },
          url: "https://mailcripty.com/piani",
          offers: [
            { name: "Prova gratuita 30 giorni — 10 GB", price: "0" },
            { name: "Top — 15 GB", price: "19.90" },
            { name: "Pro — 40 GB", price: "39.70" },
          ].map((o) => ({
            "@type": "Offer",
            name: o.name,
            price: o.price,
            priceCurrency: "EUR",
            availability: "https://schema.org/InStock",
            url: "https://mailcripty.com/piani",
          })),
        }),
      },
    ],
  }),
  component: PricingPage,
});

function PricingPage() {
  const { t } = useI18n();
  const { edition } = useSiteEdition();
  const { openCheckout } = usePaddleCheckout();
  const [user, setUser] = useState<{ id: string; email: string | null } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  // Nelle app i pagamenti sono disattivati: si paga solo nel browser.
  const [appMode, setAppMode] = useState<"web" | "desktop" | "mobile" | "ios">("web");
  useEffect(() => {
    setAppMode(isIOSApp() ? "ios" : isMobileApp() ? "mobile" : isDesktopApp() ? "desktop" : "web");
  }, []);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ? { id: data.user.id, email: data.user.email ?? null } : null);
    });
  }, []);

  const buyIos = async (tier: "pro" | "top") => {
    if (!user) {
      toast.info("Accedi per abbonarti");
      return;
    }
    setBusy(tier);
    try {
      const { purchaseIosPlan } = await import("@/lib/ios-iap");
      await purchaseIosPlan(tier);
      toast.success("Abbonamento avviato");
    } catch (e) {
      toast.error("Acquisto non completato", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setBusy(null);
    }
  };

  const restoreIos = async () => {
    try {
      const { restoreIosPurchases } = await import("@/lib/ios-iap");
      await restoreIosPurchases();
      toast.success("Acquisti ripristinati");
    } catch (e) {
      toast.error("Ripristino non riuscito", { description: e instanceof Error ? e.message : undefined });
    }
  };

  const [pending, setPending] = useState<PlanDef | null>(null);

  const buy = (plan: PlanDef) => {
    if (!plan.priceId) return;
    if (!user) {
      toast.info("Accedi per abbonarti", {
        description: "Entra nel tuo account MailCripty e poi scegli il piano.",
      });
      return;
    }
    setPending(plan);
  };

  const proceed = async (plan: PlanDef, billing: BillingData) => {
    if (!plan.priceId || !user) return;
    setBusy(plan.tier);
    try {
      await openCheckout({
        priceId: plan.priceId,
        customerEmail: user.email ?? undefined,
        customData: {
          userId: user.id,
          billingType: billing.customer_type,
          billingName: billing.company_name || billing.full_name,
          taxCode: billing.tax_code,
          vatNumber: billing.vat_number,
        },
        ...billingCheckoutFields(billing),
      });
    } catch (e) {
      toast.error("Checkout non disponibile", {
        description: e instanceof Error ? e.message : "Riprova tra poco.",
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      {user && pending && (
        <BillingDetailsDialog
          open={!!pending}
          onOpenChange={(o) => !o && setPending(null)}
          userId={user.id}
          planName={pending.name ?? pending.tier}
          onConfirmed={(b) => {
            const p = pending;
            setPending(null);
            void proceed(p, b);
          }}
        />
      )}
      <PaymentTestModeBanner />
      <header className="border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Link to="/">
            <Logo size={36} withWordmark tagline />
          </Link>
          <div className="flex items-center gap-4">
            <SiteNav />
            <Link
              to="/"
              className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
            >
              {t("nav.signin")}
            </Link>
          </div>
        </div>
      </header>

      <main className="grid-lines flex-1">
        <div className="mx-auto w-full max-w-6xl px-6 py-14">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            <Sparkles className="size-3" /> {t("pricing.badge")}
          </span>
          <h1 className="mt-6 font-mono text-4xl font-bold tracking-tight sm:text-5xl">
            <span className="text-gradient">{t("pricing.h1a")}</span>{t("pricing.h1b")}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            {t("pricing.desc")}
          </p>

          <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {PLAN_LIST.map((plan) => (
              <section
                key={plan.tier}
                className={`panel flex flex-col p-7 ${
                  plan.highlight ? "border-primary/60 shadow-[0_0_0_1px_hsl(var(--primary)/0.25)]" : ""
                }`}
              >
                {plan.highlight && (
                  <span className="mb-4 w-fit rounded-full bg-primary/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
                    {t("pricing.most")}
                  </span>
                )}
                <h2 className="font-mono text-xl font-semibold uppercase tracking-[0.16em]">
                  {plan.tier === "free" ? t("plans.freeTitle") : plan.name}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{t(`plan.${plan.tier}.tagline`)}</p>
                <span className="mt-6 inline-flex w-fit items-center gap-3">
                  <span className="font-mono text-4xl font-bold">
                    {plan.tier === "free" ? plan.priceLabel : plan.priceLabel.replace("/anno", "")}
                  </span>
                </span>

                <p className="mt-1 font-mono text-sm text-primary">
                  {t("pricing.quotaLine").replace("{q}", plan.quotaLabel)}
                </p>

                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {(plan.tier === "free" ? [1, 2, 3, 4] : [2, 3, 4]).map((n) => (
                    <li key={n} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" />
                      <span className="text-muted-foreground">{t(`plan.${plan.tier}.f${n}`)}</span>
                    </li>
                  ))}

                  {plan.tier !== "free" && (
                    <li className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" />
                      <span className="text-muted-foreground">{t("pricing.encryptedChat")}</span>
                    </li>
                  )}

                  {plan.tier !== "free" && (
                    <li className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" />
                      <span className="text-muted-foreground">
                        {plan.tier === "top" ? "+ 4 alias" : "+ 10 alias"}
                      </span>
                    </li>
                  )}
                </ul>


                {appMode === "ios" ? (
                  plan.tier === "free" ? null : (
                    <div className="mt-7 space-y-2">
                      <p className="text-xs text-muted-foreground">{iosOfferText(plan.tier === "top" ? "top" : "pro")}</p>
                      <Button
                        className="w-full"
                        variant={plan.highlight ? "default" : "gold"}
                        disabled={busy === plan.tier}
                        onClick={() => void buyIos(plan.tier === "top" ? "top" : "pro")}
                      >
                        {busy === plan.tier && <Loader2 className="size-4 animate-spin" />}
                        Inizia 30 giorni gratis
                      </Button>
                    </div>
                  )
                ) : appMode === "mobile" ? (
                  <p className="mt-7 text-center text-xs text-muted-foreground">{t("pricing.mobileNote")}</p>
                ) : appMode === "desktop" ? (
                  <div className="mt-7 space-y-2">
                    <Button className="w-full" variant={plan.highlight ? "default" : "gold"} onClick={openPlansInBrowser}>
                      {t("pricing.openBrowser")}
                    </Button>
                    <p className="text-center text-xs text-muted-foreground">{t("pricing.desktopNote")}</p>
                  </div>
                ) : edition === "european" ? (
                  <Button asChild className="mt-7 h-auto min-h-10 w-full whitespace-normal px-3 py-2 text-center leading-snug" variant={plan.highlight ? "default" : "gold"}>
                    <a href="https://mailcripty.com/piani">{t("pricing.openBrowser")}</a>
                  </Button>
                ) : plan.tier === "free" ? (
                  user ? (
                    <Button
                      className="mt-7 w-full"
                      variant="secondary"
                      disabled={busy === plan.tier}
                      onClick={() => void buy(plan)}
                    >
                      {busy === plan.tier && <Loader2 className="size-4 animate-spin" />}
                      {t("pricing.startFree")}
                    </Button>
                  ) : (
                    <Button asChild className="mt-7 w-full" variant="secondary">
                      <Link to="/">{t("pricing.startFree")}</Link>
                    </Button>
                  )
                ) : (
                  <Button
                    className="mt-7 w-full"
                    variant={plan.highlight ? "default" : "gold"}
                    disabled={busy === plan.tier}
                    onClick={() => void buy(plan)}
                  >
                    {busy === plan.tier && <Loader2 className="size-4 animate-spin" />}
                    {t("pricing.upgrade", { plan: plan.name })}
                  </Button>
                )}
              </section>
            ))}

            <section className="panel flex flex-col p-7">
              <h2 className="font-mono text-xl font-semibold uppercase tracking-[0.16em]">
                {t("plan.enterprise.name")}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("plan.enterprise.tagline")}</p>
              <span className="mt-6 inline-flex w-fit items-center gap-3">
                <span className="font-mono text-4xl font-bold">{t("plan.enterprise.price")}</span>
              </span>
              <p className="mt-1 font-mono text-sm text-primary">{t("plan.enterprise.priceNote")}</p>

              <ul className="mt-6 flex-1 space-y-3 text-sm">
                {[2, 3, 5, 6].map((n) => (
                  <li key={n} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" />
                    <span className="text-muted-foreground">{t(`plan.enterprise.f${n}`)}</span>
                  </li>
                ))}
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-success" />
                  <span className="text-muted-foreground">{t("pricing.encryptedChat")}</span>
                </li>
              </ul>

              <Button asChild className="mt-7 w-full" variant="gold">
                <Link to="/contatti">{t("pricing.enterpriseCta")}</Link>
              </Button>
              <Button
                asChild
                className="mt-3 h-auto w-full whitespace-normal py-3 text-[18px] leading-snug"
                variant="outline"
              >
                <Link to="/contatti" search={{ topic: "migrazione" }}>
                  {t("pricing.importCta")}
                </Link>
              </Button>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent(SUPPORT_CHAT_EVENT))}
                className="mt-3 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-foreground"
              >
                {t("pricing.enterpriseSupport")}
              </button>
            </section>
          </div>

          {appMode === "ios" && (
            <div className="mt-8 space-y-2 text-xs text-muted-foreground">
              <p>Il pagamento viene addebitato sull'account Apple alla conferma. L'abbonamento si rinnova automaticamente salvo disdetta almeno 24 ore prima della scadenza, da Impostazioni › Apple ID › Abbonamenti.</p>
              <div className="flex flex-wrap gap-4">
                <button type="button" className="underline" onClick={() => void restoreIos()}>Ripristina acquisti</button>
                <Link to="/eula" className="underline">Termini (EULA)</Link>
                <Link to="/privacy" className="underline">Privacy</Link>
              </div>
            </div>
          )}

          <p className="mt-10 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
            <ShieldCheck className="size-4 text-primary" /> {t("pricing.zk")}
          </p>
        </div>
        <SeoFaq items={PLANS_FAQ} />
      </main>

      <SiteFooter />
    </div>
  );
}
