import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/layout/LegalPage";

const TITLE = "Bug bounty e divulgazione responsabile — MAILCRIPTY";
const DESC =
  "Programma di segnalazione vulnerabilità di MAILCRIPTY: ambito, regole, tempi di risposta, riconoscimenti e safe harbour per i ricercatori di sicurezza.";
const URL = "https://mailcripty.com/bug-bounty";

export const Route = createFileRoute("/bug-bounty")({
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
  component: BugBountyPage,
});

function BugBountyPage() {
  return (
    <LegalPage
      eyebrow="Sicurezza"
      title="Bug bounty e divulgazione responsabile"
      intro="Accogliamo le segnalazioni di ricercatori indipendenti. Questa pagina definisce cosa rientra nel programma, come segnalare, quali tempi garantiamo e quali tutele offriamo a chi segnala in buona fede."
    >
      <LegalSection title="1. Come segnalare">
        <p>
          Invia la segnalazione a{" "}
          <a href="mailto:security@mailcripty.com" className="text-primary hover:underline">
            security@mailcripty.com
          </a>{" "}
          con oggetto <strong>[SECURITY]</strong>. Includi descrizione, impatto, passi di
          riproduzione e — se possibile — una prova di concetto minima. Se vuoi cifrare la
          segnalazione, scrivici prima: ti forniamo un canale protetto.
        </p>
      </LegalSection>

      <LegalSection title="2. Tempi di risposta">
        <ul className="ml-5 list-disc space-y-2">
          <li>
            <strong>Presa in carico:</strong> entro 3 giorni lavorativi.
          </li>
          <li>
            <strong>Valutazione e classificazione della gravità:</strong> entro 10 giorni lavorativi.
          </li>
          <li>
            <strong>Correzione:</strong> vulnerabilità critiche entro 30 giorni, le altre secondo
            priorità concordata.
          </li>
          <li>
            <strong>Divulgazione pubblica:</strong> coordinata con chi segnala, di norma dopo il
            rilascio della correzione.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Ambito incluso">
        <ul className="ml-5 list-disc space-y-2">
          <li>i domini mailcripty.com e mailcripty.app e i relativi sottodomini;</li>
          <li>le applicazioni desktop firmate distribuite dal sito;</li>
          <li>
            il modulo crittografico pubblicato in{" "}
            <a href="/codice" className="text-primary hover:underline">
              Codice crittografico
            </a>
            ;
          </li>
          <li>
            le interfacce di programmazione pubbliche, l'autenticazione, l'isolamento tra account e
            i permessi sui dati.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Fuori ambito">
        <ul className="ml-5 list-disc space-y-2">
          <li>attacchi di volume (denial of service, flood, brute force massivo);</li>
          <li>ingegneria sociale verso utenti o personale, phishing, accessi fisici;</li>
          <li>
            report generati da soli scanner automatici senza impatto dimostrato, mancanza di header
            non sfruttabili, versioni di librerie senza exploit;
          </li>
          <li>problemi su servizi di terze parti non gestiti da noi;</li>
          <li>
            limiti già dichiarati pubblicamente, come la posta scambiata con provider esterni che
            non è cifrata end-to-end.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="5. Regole di condotta">
        <p>
          Usa solo account di prova creati da te, non accedere a dati altrui, non degradare il
          servizio, non esfiltrare né conservare dati reali, e non divulgare la vulnerabilità prima
          della correzione concordata. La violazione di queste regole esclude dal programma.
        </p>
      </LegalSection>

      <LegalSection title="6. Safe harbour">
        <p>
          Chi rispetta queste regole e segnala in buona fede non sarà oggetto di azioni legali da
          parte nostra per l'attività di ricerca svolta entro l'ambito indicato. Collaboreremo per
          chiarire eventuali equivoci prima di qualsiasi iniziativa.
        </p>
      </LegalSection>

      <LegalSection title="7. Riconoscimenti e ricompense">
        <p>
          Ogni segnalazione valida riceve un riconoscimento pubblico nella hall of fame di questa
          pagina, se chi segnala lo desidera, e un piano TOP gratuito. Per le vulnerabilità di
          gravità alta o critica valutiamo caso per caso una ricompensa economica: l'importo viene
          concordato in base a impatto, qualità del report e originalità. Non esiste oggi un
          tariffario fisso e lo dichiariamo apertamente.
        </p>
      </LegalSection>

      <LegalSection title="8. Hall of fame">
        <p>
          Nessuna segnalazione valida ricevuta finora. I ricercatori che contribuiranno saranno
          elencati qui, con il nome o lo pseudonimo che indicheranno.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
