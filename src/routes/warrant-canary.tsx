import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/layout/LegalPage";

const TITLE = "Warrant Canary — MAILCRIPTY";
const DESC =
  "Dichiarazione periodica di MAILCRIPTY sull'assenza di ordini segreti, richieste di backdoor o consegne massive di dati. Ultimo aggiornamento e prossima scadenza.";
const URL = "https://mailcripty.com/warrant-canary";

// Aggiornare a ogni revisione periodica della dichiarazione.
const LAST_UPDATE = "7 settembre 2026";
const NEXT_UPDATE = "7 ottobre 2026";

export const Route = createFileRoute("/warrant-canary")({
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
          dateModified: "2026-09-07",
          author: { "@type": "Organization", name: "MAILCRIPTY" },
          publisher: { "@type": "Organization", name: "MAILCRIPTY" },
        }),
      },
    ],
  }),
  component: WarrantCanaryPage,
});

function WarrantCanaryPage() {
  return (
    <LegalPage
      eyebrow="Trasparenza"
      title="Warrant Canary"
      intro={`Dichiarazione periodica sull'assenza di ordini segreti o richieste occulte di accesso ai dati. Ultimo aggiornamento: ${LAST_UPDATE} · Prossimo aggiornamento previsto: ${NEXT_UPDATE}.`}
    >
      <LegalSection title="1. Dichiarazione">
        <p>
          Alla data del <strong>{LAST_UPDATE}</strong>, MAILCRIPTY dichiara che:
        </p>
        <ul className="ml-5 list-disc space-y-2">
          <li>non ha ricevuto alcun ordine segreto che vieti di informarne gli utenti;</li>
          <li>
            non ha ricevuto alcuna richiesta di inserire backdoor, indebolire la crittografia o
            consegnare chiavi crittografiche;
          </li>
          <li>non ha consegnato ad alcuna autorità copie massive del database o dei messaggi;</li>
          <li>
            non ha subito alcuna compromissione nota dei propri sistemi che abbia esposto dati degli
            utenti.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="2. Come leggere questa pagina">
        <p>
          Questa dichiarazione viene rinnovata con cadenza mensile. Se la pagina non viene
          aggiornata entro la data prevista, oppure una delle affermazioni sopra viene rimossa,
          l'assenza stessa va interpretata come un segnale: potrebbe indicare che non siamo
          giuridicamente liberi di dichiarare il contrario.
        </p>
      </LegalSection>

      <LegalSection title="3. Cosa possiamo comunque consegnare">
        <p>
          Anche in presenza di un ordine valido dell'autorità competente, non possiamo consegnare il
          contenuto dei messaggi: è cifrato end-to-end e la chiave non è in nostro possesso. Ciò che
          tecnicamente esiste sono i metadati di consegna descritti nella pagina{" "}
          <a href="/trasparenza" className="text-primary hover:underline">
            Trasparenza
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="4. Richieste delle autorità">
        <p>
          Rispondiamo esclusivamente a richieste provenienti da autorità competenti secondo la legge
          applicabile e, dove non ci sia un divieto di legge, informiamo l'utente interessato. Le
          richieste vanno inviate a{" "}
          <a href="mailto:info@mailcripty.com" className="text-primary hover:underline">
            info@mailcripty.com
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
