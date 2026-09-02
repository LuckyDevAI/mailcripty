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

export const Route = createFileRoute("/home")({
  head: () => ({
    meta: [
      { title: "MailCripty — Email cifrata end-to-end per aziende e privati" },
      {
        name: "description",
        content:
          "Contratti, fatture e dati fiscali al sicuro: MailCripty cifra le email end-to-end sul tuo dispositivo. Zero tracking, architettura zero-knowledge, conforme GDPR.",
      },
      {
        property: "og:title",
        content: "MailCripty — Email cifrata end-to-end per aziende e privati",
      },
      {
        property: "og:description",
        content:
          "La tua posta non è un cartellone pubblicitario. Crittografia end-to-end a prova di intercettazione, zero tracking, zero compromessi.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomeLanding,
});

const problems = [
  {
    icon: MailWarning,
    title: "Fatture e coordinate bancarie",
    desc: "Facili prede per attacchi di tipo BEC (Business Email Compromise) e deviazione pagamenti.",
  },
  {
    icon: FileLock2,
    title: "Accordi e NDA",
    desc: "Proprietà intellettuale esposta su server commerciali che indicizzano le caselle di posta.",
  },
  {
    icon: AlertTriangle,
    title: "Dati personali e documenti",
    desc: "Codici fiscali, carte d'identità e ricevute archiviati a tempo indeterminato e rivenduti ai data broker.",
  },
];

const comparison = [
  {
    feature: "Crittografia End-to-End",
    legacy: "Rara o parziale (solo in transito TLS)",
    mailcripty: "Sempre attiva (chiavi sul dispositivo)",
  },
  {
    feature: "Accesso del Provider",
    legacy: "Legge e analizza i metadati per i profili ad",
    mailcripty: "Zero-Knowledge: nemmeno noi leggiamo i dati",
  },
  {
    feature: "Tracking & Pixel spia",
    legacy: "Integrati per tracciare aperture e IP",
    mailcripty: "Bloccati alla radice (No tracking, no party)",
  },
  {
    feature: "Allegati sensibili",
    legacy: "Esposti sul cloud non cifrato",
    mailcripty: "Crittografati prima dell'invio",
  },
];

const business = [
  {
    title: "Protezione Legale e Fiscale",
    desc: "Contratti, bilanci provvisori e buste paga al sicuro da infiltrazioni e data leak.",
  },
  {
    title: "Gestione Centralizzata",
    desc: "Console per il controllo degli accessi del team, conservazione sicura e conformità automatica al GDPR.",
  },
  {
    title: "Dominio Personalizzato",
    desc: "Utilizza il tuo dominio aziendale (@tuaazienda.com) con la corazza crittografica di MailCripty.",
  },
];

const personal = [
  {
    title: "Privacy Senza Configurazione",
    desc: "Nessun software complicato o scambio manuale di chiavi PGP. Funziona al primo clic da web e app.",
  },
  {
    title: "Stop al Profiling",
    desc: "Elimina i pixel di tracciamento nelle newsletter e impedisci che le tue abitudini di spesa diventino lead pubblicitari.",
  },
  {
    title: "Archiviazione Sicura",
    desc: "Uno spazio protetto per ricevute di bonifici, rogiti e referti medici.",
  },
];

const network = [
  {
    icon: Users,
    title: "Invita i tuoi interlocutori",
    desc: "Invia un invito diretto a colleghi, commercialisti, clienti e fornitori con un clic dalla tua dashboard.",
  },
  {
    icon: PenLine,
    title: "Firma crittografata automatica",
    desc: 'Aggiungi a fondo pagina il badge "Questa comunicazione è protetta da MailCripty.com — Passa anche tu alla posta blindata".',
  },
  {
    icon: UserCheck,
    title: "Onboarding immediato per chi ti risponde",
    desc: "I tuoi contatti possono leggere e rispondere ai tuoi messaggi cifrati istantaneamente, creando un account di prova gratuito in 30 secondi.",
  },
];

const steps = [
  {
    icon: PenLine,
    title: "Scrivi",
    desc: "Componi il messaggio e allega file di qualsiasi dimensione dalla web app o client dedicato.",
  },
  {
    icon: KeyRound,
    title: "Cifra",
    desc: "MailCripty applica la cifratura a livello locale sul tuo dispositivo prima che i dati tocchino la rete.",
  },
  {
    icon: Send,
    title: "Invia",
    desc: "Solo il destinatario possiede la chiave privata univoca per decifrare il testo e gli allegati.",
  },
];

function HomeLanding() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Logo size={36} withWordmark tagline />
          <nav className="flex items-center gap-2">
            <Link to="/piani" className="hidden font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground sm:inline">
              Piani
            </Link>
            <Button asChild variant="gold" size="sm">
              <Link to="/">Crea account</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="grid-lines flex-1">
        {/* Hero */}
        <section className="mx-auto w-full max-w-5xl px-6 pb-16 pt-16 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            <Lock className="size-3" /> zero-knowledge
          </span>
          <h1 className="mt-6 text-balance font-mono text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            La tua posta non è un cartellone pubblicitario.{" "}
            <span className="text-gradient">Rendila illeggibile a chiunque tranne a te.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-3xl text-lg leading-relaxed text-muted-foreground">
            Contratti, contabili di bonifico, dati fiscali e comunicazioni confidenziali. Ogni giorno
            le email standard viaggiano in chiaro. <strong className="text-foreground">MailCripty</strong>{" "}
            protegge aziende e privati con crittografia end-to-end a prova di intercettazione. Zero
            tracking, zero compromessi.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Button asChild variant="gold" size="lg">
              <Link to="/">Crea il tuo account sicuro</Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link to="/piani">Scopri i piani per aziende</Link>
            </Button>
          </div>
          <p className="mt-5 font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
            Nessuna carta di credito richiesta per la prova · Conforme a GDPR, HIPAA e standard
            zero-knowledge
          </p>
        </section>

        {/* Problema */}
        <section className="border-t border-border bg-surface/40">
          <div className="mx-auto w-full max-w-6xl px-6 py-16">
            <h2 className="font-mono text-2xl font-bold tracking-tight sm:text-3xl">
              Il Problema: l'illusione della sicurezza via email
            </h2>
            <p className="mt-4 max-w-3xl text-muted-foreground">
              Inviare un'email tradizionale equivale a spedire una cartolina postale: chiunque si
              trovi lungo il tragitto (provider di rete, server terzi, attaccanti man-in-the-middle)
              può leggerne il contenuto.
            </p>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {problems.map((p) => (
                <article key={p.title} className="panel p-6">
                  <span className="inline-flex rounded-lg border border-border bg-surface-raised p-2 text-destructive">
                    <p.icon className="size-5" />
                  </span>
                  <h3 className="mt-4 font-semibold">{p.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{p.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Confronto */}
        <section className="mx-auto w-full max-w-6xl px-6 py-16">
          <h2 className="font-mono text-2xl font-bold tracking-tight sm:text-3xl">
            Perché MailCripty: architettura a conoscenza zero
          </h2>
          <div className="mt-8 overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="bg-surface-raised">
                <tr>
                  <th className="px-5 py-4 font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    Caratteristica
                  </th>
                  <th className="px-5 py-4 font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    Email tradizionale
                  </th>
                  <th className="px-5 py-4 font-mono text-xs uppercase tracking-[0.16em] text-primary">
                    MailCripty
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparison.map((row) => (
                  <tr key={row.feature} className="border-t border-border">
                    <td className="px-5 py-4 font-medium">{row.feature}</td>
                    <td className="px-5 py-4 text-muted-foreground">{row.legacy}</td>
                    <td className="px-5 py-4 font-medium text-foreground">
                      <span className="inline-flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                        {row.mailcripty}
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
              <h2 className="mt-4 font-mono text-xl font-bold">Per le Aziende</h2>
              <ul className="mt-5 space-y-4">
                {business.map((b) => (
                  <li key={b.title}>
                    <p className="font-medium">{b.title}</p>
                    <p className="text-sm text-muted-foreground">{b.desc}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="panel p-7">
              <span className="inline-flex rounded-lg border border-border bg-surface-raised p-2 text-primary">
                <ShieldCheck className="size-5" />
              </span>
              <h2 className="mt-4 font-mono text-xl font-bold">Per i Privati</h2>
              <ul className="mt-5 space-y-4">
                {personal.map((b) => (
                  <li key={b.title}>
                    <p className="font-medium">{b.title}</p>
                    <p className="text-sm text-muted-foreground">{b.desc}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Rete */}
        <section className="mx-auto w-full max-w-6xl px-6 py-16">
          <h2 className="font-mono text-2xl font-bold tracking-tight sm:text-3xl">
            Proteggi tutta la tua rete: avvisa clienti e partner
          </h2>
          <p className="mt-4 max-w-3xl text-muted-foreground">
            La vera sicurezza è una strada a doppio senso: un canale cifrato serve a poco se l'altra
            parte risponde da una casella vulnerabile.
          </p>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {network.map((n) => (
              <article key={n.title} className="panel p-6">
                <span className="inline-flex rounded-lg border border-border bg-surface-raised p-2 text-primary">
                  <n.icon className="size-5" />
                </span>
                <h3 className="mt-4 font-semibold">{n.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{n.desc}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Step */}
        <section className="border-t border-border bg-surface/40">
          <div className="mx-auto w-full max-w-6xl px-6 py-16">
            <h2 className="font-mono text-2xl font-bold tracking-tight sm:text-3xl">
              Come funziona in 3 step
            </h2>
            <ol className="mt-10 grid gap-5 md:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.title} className="panel p-6">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-3xl font-bold text-primary/40">0{i + 1}</span>
                    <span className="rounded-lg border border-border bg-surface-raised p-2 text-primary">
                      <s.icon className="size-5" />
                    </span>
                  </div>
                  <h3 className="mt-4 font-semibold">{s.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{s.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* CTA finale */}
        <section className="mx-auto w-full max-w-4xl px-6 py-20 text-center">
          <h2 className="text-balance font-mono text-2xl font-bold leading-snug sm:text-3xl">
            La riservatezza non è un'opzione per pochi, è il nuovo standard di sicurezza. Avvisa i
            tuoi clienti e contatti: prova <span className="text-gradient">mailcripty.com</span>.
          </h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild variant="gold" size="lg">
              <Link to="/">Inizia subito con MailCripty</Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link to="/">Invita un contatto o fornitore</Link>
            </Button>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
            <a href="#confronto" className="hover:text-foreground">
              Documentazione crittografica (Whitepaper)
            </a>
            <span aria-hidden>•</span>
            <a href="#confronto" className="hover:text-foreground">
              Audit di sicurezza
            </a>
            <span aria-hidden>•</span>
            <Link to="/gdpr" className="hover:text-foreground">
              Conformità GDPR
            </Link>
            <span aria-hidden>•</span>
            <Link to="/eula" className="hover:text-foreground">
              Termini di servizio
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
