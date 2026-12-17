import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { Download } from "lucide-react";
import cryptoSource from "@/lib/crypto.ts?raw";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";

const TITLE = "Codice del modulo crittografico — MAILCRIPTY";
const DESC =
  "Sorgente pubblico e verificabile del modulo di cifratura end-to-end del client MAILCRIPTY: AES-256-GCM, RSA-OAEP 2048 e Argon2id per la Master Password.";
const URL = "https://mailcripty.com/codice";
const GITHUB_REPO = "https://github.com/toptickets/mailcripty.com";

export const Route = createFileRoute("/codice")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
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
          "@type": "SoftwareSourceCode",
          name: "MAILCRIPTY client crypto module",
          description: DESC,
          url: URL,
          codeRepository: URL,
          programmingLanguage: "TypeScript",
          inLanguage: "it",
          author: { "@type": "Organization", name: "MAILCRIPTY" },
        }),
      },
    ],
  }),
  component: CodePage,
});

function CodePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/">
            <Logo size={36} withWordmark tagline />
          </Link>
          <Link
            to="/trasparenza"
            className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
          >
            Trasparenza
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-14">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Codice aperto alla revisione
        </p>
        <h1 className="mt-2 text-3xl font-semibold">Modulo crittografico del client</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Questo è il codice che cifra e decifra i messaggi nel browser: generazione della coppia di
          chiavi RSA-OAEP 2048, cifratura ibrida AES-256-GCM, protezione della chiave privata con
          Argon2id (64 MiB, 3 passate) e cifratura degli allegati. La pagina serve direttamente il
          file usato in produzione, quindi non può divergere dalla versione in esecuzione: chiunque
          può verificare che nessuna chiave e nessun testo in chiaro venga inviato al server.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a
            href="/api/public/crypto-source"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-xs text-primary transition-colors hover:border-primary"
          >
            <Download className="size-3.5" /> Scarica il sorgente (.ts)
          </a>
          <a
            href={GITHUB_REPO}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-xs text-primary transition-colors hover:border-primary"
          >
            Repository pubblico su GitHub →
          </a>
          <Link
            to="/sicurezza"
            className="font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            Sicurezza e audit →
          </Link>
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          Il codice è pubblicato con licenza MIT. Chiunque può confrontare l'impronta SHA-256 del
          file scaricato qui con quello del repository: se coincidono, il codice in esecuzione è
          esattamente quello pubblicato.
        </p>

        <p className="mt-6 text-xs text-muted-foreground">
          Nota: è pubblicato il modulo crittografico, non l'intera applicazione. Segnalazioni e
          revisioni a{" "}
          <a href="mailto:info@mailcripty.com" className="text-primary hover:underline">
            info@mailcripty.com
          </a>
          .
        </p>

        <pre className="panel mt-6 overflow-x-auto p-5 text-[12px] leading-relaxed">
          <code className="font-mono">{cryptoSource}</code>
        </pre>
      </main>

      <SiteFooter />
    </div>
  );
}
