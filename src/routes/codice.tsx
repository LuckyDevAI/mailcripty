import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { CRYPTO_SOURCES } from "@/lib/crypto-sources";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";

const TITLE = "Codice del modulo crittografico — MAILCRIPTY";
const DESC =
  "Sorgente pubblico e verificabile del modulo di cifratura end-to-end del client MAILCRIPTY: AES-256-GCM, RSA-OAEP 2048 con ML-KEM-768 e Argon2id per la Master Password.";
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
          chiavi RSA-OAEP 2048 e ML-KEM-768, cifratura AES-256-GCM di messaggi, allegati e chat,
          protezione della chiave privata con Argon2id (64 MiB, 3 passate). La pagina mostra
          direttamente i sorgenti da cui viene compilata l'app: chiunque può verificare come nascono
          le chiavi e cosa viene inviato al server.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {CRYPTO_SOURCES.map(({ file }) => (
            <a
              key={file}
              href={`/api/public/crypto-source?file=${file}`}
              download={file}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-raised px-3 py-2 font-mono text-xs text-primary transition-colors hover:border-primary"
            >
              <Download className="size-3.5" /> {file}
            </a>
          ))}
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
          Il codice è pubblicato con licenza MIT. Chiunque può confrontare l'impronta SHA-256 dei
          file scaricati qui con quelli del repository. Il confronto riguarda i sorgenti: il browser
          esegue la loro versione compilata.
        </p>

        <p className="mt-6 text-xs text-muted-foreground">
          Nota: è pubblicato il modulo crittografico, non l'intera applicazione. Segnalazioni e
          revisioni a{" "}
          <a href="mailto:security@mailcripty.com" className="text-primary hover:underline">
            security@mailcripty.com
          </a>
          .
        </p>

        {CRYPTO_SOURCES.map(({ file, title, source }) => (
          <section key={file} className="mt-8">
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="mt-1 font-mono text-xs text-muted-foreground">{file}</p>
            <pre className="panel mt-3 overflow-x-auto p-5 text-[12px] leading-relaxed">
              <code className="font-mono">{source}</code>
            </pre>
          </section>
        ))}
      </main>

      <SiteFooter />
    </div>
  );
}
