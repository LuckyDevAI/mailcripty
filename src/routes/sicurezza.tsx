import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/layout/LegalPage";
import { SearchArchitectureDiagram } from "@/components/security/SearchArchitectureDiagram";

const TITLE = "Sicurezza e audit — MAILCRIPTY";
const DESC =
  "Protezioni attive su MAILCRIPTY: cifratura end-to-end, CSP, HSTS, isolamento dei dati, verifica delle firme, stato delle verifiche indipendenti e roadmap di audit.";
const URL = "https://mailcripty.com/sicurezza";

export const Route = createFileRoute("/sicurezza")({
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
          "@type": "TechArticle",
          headline: TITLE,
          description: DESC,
          url: URL,
          inLanguage: "it",
          author: { "@type": "Organization", name: "MAILCRIPTY" },
          publisher: { "@type": "Organization", name: "MAILCRIPTY" },
        }),
      },
    ],
  }),
  component: SecurityPage,
});

function SecurityPage() {
  return (
    <LegalPage
      eyebrow="Sicurezza"
      title="Sicurezza e audit"
      intro="Elenco verificabile delle protezioni oggi attive su MAILCRIPTY, delle verifiche svolte e di quelle ancora da completare."
    >
      <LegalSection title="1. Protezioni attive oggi">
        <ul className="list-disc space-y-2 pl-5">
          <li>Cifratura end-to-end AES-256-GCM con buste di chiave RSA-OAEP 2048, affiancate da ML-KEM-768 per i nuovi messaggi, allegati e chat tra account aggiornati.</li>
          <li>Chiavi private generate e custodite sul dispositivo, protette da Argon2id (64 MiB, 3 passate) o da PassKey WebAuthn.</li>
          <li>Content Security Policy stretta, per limitare l'esecuzione di codice non previsto (difesa contro XSS).</li>
          <li>HSTS in produzione, protezione anti-clickjacking, X-Content-Type-Options, Referrer-Policy, Permissions-Policy e COOP.</li>
          <li>Isolamento dei dati a livello di database: ogni riga è accessibile solo al proprietario, applicato dal database stesso e non dall'interfaccia.</li>
          <li>Cloudflare Turnstile su registrazione, contatti e assistenza, contro registrazioni automatiche e abusi.</li>
          <li>Filtro antispam lato server che apprende dalle segnalazioni, con secondo livello di controllo indipendente dal browser.</li>
          <li>Aggiornamenti dell'app desktop firmati Ed25519 e pacchetti con hash SHA-256 pubblicato.</li>
          <li>Scansioni di sicurezza automatiche periodiche su database, permessi e dipendenze.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Architettura della ricerca cifrata locale">
        <p className="mb-4">
          Come cerchiamo nelle tue email senza che il server veda mai il contenuto o le parole cercate.
        </p>
        <SearchArchitectureDiagram />
      </LegalSection>

      <LegalSection title="2. Verifiche svolte">
        <p>
          Il servizio è sottoposto a controlli automatici ricorrenti su configurazione del database,
          permessi di accesso, funzioni privilegiate e dipendenze software; le anomalie rilevate
          vengono corrette e riverificate. Questi controlli riducono le classi di errore più comuni,
          ma non equivalgono a un penetration test manuale.
        </p>
      </LegalSection>

      <LegalSection title="3. Verifiche non ancora completate">
        <p>
          Non è ancora stato completato un audit indipendente di terze parti né la pubblicazione
          integrale del codice del client. Finché questi due passaggi non saranno completati,
          consigliamo a chi tratta dati ad altissimo rischio di valutare il servizio di conseguenza:
          preferiamo dichiararlo apertamente piuttosto che lasciarlo intendere.
        </p>
      </LegalSection>

      <LegalSection title="4. Roadmap">
        <ul className="list-disc space-y-2 pl-5">
          <li>Pubblicazione del whitepaper tecnico esteso su gestione e rotazione delle chiavi.</li>
          <li>Apertura del codice del client crittografico per revisione pubblica.</li>
          <li>Penetration test e audit crittografico affidati a un laboratorio indipendente, con relazione pubblicata.</li>
          <li>Programma continuativo di segnalazione vulnerabilità.</li>
        </ul>
      </LegalSection>

      <LegalSection title="5. Segnalare una vulnerabilità">
        <p>
          Scrivi a{" "}
          <a href="mailto:security@mailcripty.com" className="text-primary hover:underline">
            security@mailcripty.com
          </a>{" "}
          indicando passi di riproduzione e impatto. Non divulgare pubblicamente il problema prima
          della correzione; rispondiamo con priorità e riconosciamo pubblicamente chi lo desidera.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
