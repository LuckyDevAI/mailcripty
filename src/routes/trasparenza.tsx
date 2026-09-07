import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/layout/LegalPage";

const TITLE = "Trasparenza e whitepaper tecnico — MAILCRIPTY";
const DESC =
  "Come funziona la crittografia di MAILCRIPTY: gestione delle chiavi, algoritmi, metadati conservati, limiti noti e stato degli audit indipendenti.";
const URL = "https://mailcripty.com/trasparenza";

export const Route = createFileRoute("/trasparenza")({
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
  component: TransparencyPage,
});

function TransparencyPage() {
  return (
    <LegalPage
      eyebrow="Trasparenza"
      title="Whitepaper tecnico e trasparenza"
      intro="Questa pagina descrive in modo verificabile come MAILCRIPTY cifra i messaggi, dove vivono le chiavi, quali metadati restano sui nostri server e quali sono oggi i limiti dichiarati del servizio."
    >
      <LegalSection title="1. Modello crittografico">
        <p>
          Ogni messaggio viene cifrato nel browser con <strong>AES-256-GCM</strong> usando una
          chiave di sessione generata casualmente. La chiave di sessione viene poi cifrata con la
          chiave pubblica <strong>RSA-OAEP 2048</strong> di ciascun destinatario. Il server riceve e
          conserva solo testo cifrato e le buste delle chiavi: non ha mai accesso al contenuto in
          chiaro.
        </p>
        <p>
          Il codice che esegue queste operazioni è pubblico e ispezionabile:{" "}
          <a href="/codice" className="text-primary hover:underline">
            modulo crittografico del client
          </a>
          . La pagina serve lo stesso file usato in produzione.
        </p>
      </LegalSection>

      <LegalSection title="2. Gestione delle chiavi">
        <p>
          La coppia di chiavi viene generata sul dispositivo dell'utente. La chiave privata è
          protetta da una <strong>Master Password</strong> derivata con <strong>PBKDF2</strong> a
          250.000 iterazioni e non lascia mai il dispositivo in forma leggibile. L'accesso al conto
          identifica la persona; la Master Password o la PassKey sbloccano le chiavi. In alternativa
          è possibile usare una <strong>PassKey</strong> (WebAuthn) del sistema operativo.
        </p>
        <p>
          Conseguenza diretta e non aggirabile: se la Master Password viene persa, i messaggi già
          cifrati non sono recuperabili — nemmeno da noi. Non esiste alcuna chiave di riserva, di
          amministrazione o di recupero lato server.
        </p>
      </LegalSection>

      <LegalSection title="3. Metadati che conserviamo">
        <p>
          Conserviamo solo i metadati strettamente necessari alla consegna e alla sicurezza:
          identificativi di mittente e destinatario, data e ora, dimensione del messaggio, stato di
          lettura e cartella. Non conserviamo oggetto in chiaro, corpo, allegati in chiaro, né
          cronologie di navigazione o profilazione pubblicitaria dei contenuti.
        </p>
      </LegalSection>

      <LegalSection title="4. Posta esterna: limite dichiarato">
        <p>
          I messaggi scambiati con indirizzi non MAILCRIPTY (Gmail, Outlook e simili) non possono
          essere protetti end-to-end, perché il destinatario non possiede una chiave del nostro
          sistema. Questi messaggi sono contrassegnati nell'interfaccia con l'avviso
          <strong> «NON CIFRATA»</strong>. La protezione end-to-end vale tra caselle MAILCRIPTY e
          per i messaggi protetti condivisi tramite link e codice.
        </p>
      </LegalSection>

      <LegalSection title="5. Infrastruttura e integrità del software">
        <p>
          I pacchetti dell'app desktop pubblicati sul sito espongono il proprio hash{" "}
          <strong>SHA-256</strong>, verificabile prima dell'installazione, e gli aggiornamenti sono
          firmati con <strong>Ed25519</strong>: l'app rifiuta qualsiasi aggiornamento la cui firma
          non corrisponda alle chiavi pubbliche note.
        </p>
      </LegalSection>

      <LegalSection title="6. Stato attuale: cosa non possiamo ancora dichiarare">
        <p>
          Per onestà verso chi valuta il servizio: il codice sorgente del client non è ad oggi
          pubblicato integralmente e non è stato completato un audit di sicurezza indipendente di
          terze parti. Chi tratta dati ad altissimo rischio deve tenerne conto nella propria
          valutazione. Lo stato dei lavori è descritto nella pagina{" "}
          <a href="/sicurezza" className="text-primary hover:underline">
            Sicurezza e audit
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="7. Contatti per verifiche tecniche">
        <p>
          Ricercatori, clienti e revisori possono richiedere dettagli tecnici o segnalare
          vulnerabilità scrivendo a{" "}
          <a href="mailto:info@mailcripty.com" className="text-primary hover:underline">
            info@mailcripty.com
          </a>
          . Rispondiamo alle segnalazioni di sicurezza con priorità.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
