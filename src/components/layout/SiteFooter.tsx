import { Link } from "@tanstack/react-router";
import { Github, KeyRound, Lock, Mail, MonitorDown, ServerOff, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { LanguagePicker } from "@/components/layout/LanguagePicker";

const columns: { title: string; items: string[] }[] = [
  {
    title: "Prodotto",
    items: ["Cassaforte cifrata", "Posta in arrivo realtime", "Rubrica a chiave pubblica", "Impronte di verifica"],
  },
  {
    title: "Sicurezza",
    items: ["AES-256-GCM", "RSA-OAEP 2048", "PBKDF2 · 250k iterazioni", "Architettura zero-knowledge"],
  },
  {
    title: "Piani",
    items: ["Free · 1 GB gratis", "Pro · 10 GB · 10 €/anno", "Top · 50 GB · 40 €/anno"],
  },
  {
    title: "Piattaforme",
    items: ["Web app", "Windows", "macOS", "Linux"],
  },
];

const legalLinks = [
  { to: "/eula", label: "EULA" },
  { to: "/cookie", label: "Cookie" },
  { to: "/gdpr", label: "GDPR europeo" },
  { to: "/privacy", label: "Privacy" },
] as const;

const START_YEAR = 2020;

export function SiteFooter() {
  const currentYear = new Date().getFullYear();
  const endYear = Math.max(currentYear + 4, 2030);


  

  return (
    <footer className="border-t border-border bg-surface/60">
      <div className="mx-auto w-full max-w-6xl px-6 py-12">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr_1fr]">
          <div>
            <Logo size={44} withWordmark tagline />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Posta elettronica cifrata end-to-end. Le chiavi si generano e restano nel tuo
              dispositivo: il server conserva soltanto blob illeggibili.
            </p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {[
                { icon: ShieldCheck, label: "E2EE" },
                { icon: ServerOff, label: "Zero-knowledge" },
                { icon: KeyRound, label: "Chiavi locali" },
              ].map((b) => (
                <li
                  key={b.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-raised px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground"
                >
                  <b.icon className="size-3 text-primary" /> {b.label}
                </li>
              ))}
            </ul>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-foreground">
                {col.title}
              </h3>
              <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                {col.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-foreground">
              Legale
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              {legalLinks.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="transition-colors hover:text-foreground">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-border pt-6 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
          <p className="font-mono text-xs">
            MAILCRIPTY
            <br />
            © {START_YEAR}-{endYear}
            <br />
            Tutti i diritti riservati
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="mailto:support@mailcripty.app"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <Mail className="size-4" /> support@mailcripty.app
            </a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <Github className="size-4" /> Codice
            </a>
            <Link to="/piani" className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
              <Sparkles className="size-4" /> Piani e prezzi
            </Link>
            <Link
              to="/"
              hash="desktop"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <MonitorDown className="size-4" /> App desktop
            </Link>
            <Link to="/" className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
              <Lock className="size-4" /> Accedi
            </Link>
            <LanguagePicker />
          </div>
        </div>
      </div>
    </footer>
  );
}
