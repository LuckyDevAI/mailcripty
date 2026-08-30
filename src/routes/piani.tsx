import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { PLAN_LIST } from "@/lib/plans";
import { toast } from "sonner";

export const Route = createFileRoute("/piani")({
  head: () => ({
    meta: [
      { title: "Piani e prezzi — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Free 1 GB gratis, Pro 10 GB a 10 €/anno, Top 50 GB a 40 €/anno. Spazio cifrato end-to-end con chiavi che restano sul tuo dispositivo.",
      },
      { property: "og:title", content: "Piani e prezzi — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Scegli lo spazio cifrato: 1 GB gratis, 10 GB a 10 €/anno, 50 GB a 40 €/anno.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PricingPage,
});

function PricingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/">
            <Logo size={36} withWordmark tagline />
          </Link>
          <Link
            to="/"
            className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
          >
            Accedi
          </Link>
        </div>
      </header>

      <main className="grid-lines flex-1">
        <div className="mx-auto w-full max-w-6xl px-6 py-14">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            <Sparkles className="size-3" /> piani mailcripty
          </span>
          <h1 className="mt-6 font-mono text-4xl font-bold tracking-tight sm:text-5xl">
            Spazio <span className="text-gradient">cifrato</span>, prezzi chiari
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            Ogni piano usa la stessa cifratura end-to-end: cambia solo lo spazio a tua
            disposizione. Nessun costo nascosto, pagamento annuale.
          </p>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {PLAN_LIST.map((plan) => (
              <section
                key={plan.tier}
                className={`panel flex flex-col p-7 ${
                  plan.highlight ? "border-primary/60 shadow-[0_0_0_1px_hsl(var(--primary)/0.25)]" : ""
                }`}
              >
                {plan.highlight && (
                  <span className="mb-4 w-fit rounded-full bg-primary/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
                    Più scelto
                  </span>
                )}
                <h2 className="font-mono text-xl font-semibold uppercase tracking-[0.16em]">
                  {plan.name}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{plan.tagline}</p>
                <p className="mt-6 font-mono text-4xl font-bold">{plan.priceLabel}</p>
                <p className="mt-1 font-mono text-sm text-primary">{plan.quotaLabel} di spazio</p>

                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" />
                      <span className="text-muted-foreground">{f}</span>
                    </li>
                  ))}
                </ul>

                {plan.tier === "free" ? (
                  <Button asChild className="mt-7 w-full" variant="secondary">
                    <Link to="/">Inizia gratis</Link>
                  </Button>
                ) : (
                  <Button
                    className="mt-7 w-full"
                    variant={plan.highlight ? "default" : "gold"}
                    onClick={() =>
                      toast.info("Pagamenti in arrivo", {
                        description: `Il piano ${plan.name} (${plan.priceLabel}) sarà attivabile appena i pagamenti saranno abilitati.`,
                      })
                    }
                  >
                    Passa a {plan.name}
                  </Button>
                )}
              </section>
            ))}
          </div>

          <p className="mt-10 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
            <ShieldCheck className="size-4 text-primary" /> Zero-knowledge su tutti i piani
          </p>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
