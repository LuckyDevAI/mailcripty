import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/layout/LegalPage";

const TITLE = "Trasparenza e whitepaper tecnico — MAILCRIPTY";
const DESC =
  "Come funziona la crittografia di MAILCRIPTY: gestione delle chiavi, algoritmi, metadati conservati, limiti noti, uso dell'intelligenza artificiale (AI Act) e stato degli audit indipendenti.";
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
      updated="30 dicembre 2026"
      intro="Questa pagina descrive in modo verificabile come MAILCRIPTY cifra i messaggi, dove vivono le chiavi, quali metadati restano sui nostri server e quali sono oggi i limiti dichiarati del servizio."
    >
      <LegalSection title="1. Modello crittografico">
        <p>
          Ogni messaggio viene cifrato nel browser con <strong>AES-256-GCM</strong> usando una
          chiave di sessione generata casualmente. La chiave di sessione viene poi cifrata con la
          chiave pubblica <strong>RSA-OAEP 2048</strong> di ciascun destinatario, insieme a{" "}
          <strong>ML-KEM-768</strong>, lo standard pensato per resistere ai computer quantistici: per
          aprirla servono entrambe le chiavi. Il server riceve e
          conserva solo testo cifrato e le buste delle chiavi: non ha mai accesso al contenuto in
          chiaro.
        </p>
        <p>
          Il codice che esegue queste operazioni è pubblico e ispezionabile:{" "}
          <a href="/codice" className="text-primary hover:underline">
            modulo crittografico del client
          </a>
          . La pagina mostra gli stessi sorgenti da cui viene compilata l'app.
        </p>
        <p>
          La protezione ibrida vale per messaggi, allegati e chat nuovi, quando il destinatario ha già
          la chiave aggiornata, creata al primo sblocco della cassetta. Fino ad allora la chiave di
          sessione è protetta dal solo RSA-OAEP. I messaggi già salvati non vengono ricifrati.
        </p>
      </LegalSection>

      <LegalSection title="2. Ciclo di vita delle chiavi">
        <p>
          <strong>Creazione.</strong> La coppia RSA-OAEP 2048 (SHA-256) viene generata sul
          dispositivo con <code>crypto.subtle.generateKey</code> del browser, usando il generatore
          casuale del sistema operativo. La chiave pubblica viene caricata sul server in formato
          JWK; la chiave privata resta locale. La coppia ML-KEM-768 nasce sullo stesso dispositivo da
          un numero casuale separato ed è custodita insieme a quella RSA.
        </p>
        <p>
          <strong>Custodia.</strong> La chiave privata viene esportata in JWK e cifrata con
          AES-256-GCM (IV casuale a 96 bit) usando una chiave derivata dalla Master Password con
          Argon2id (64 MiB di memoria, 3 passate, salt casuale a 128 bit); i parametri sono legati
          al dato cifrato, quindi non possono essere abbassati dal server. Le chiavi protette con il
          metodo precedente (PBKDF2, 250.000 iterazioni) vengono convertite al primo sblocco. Sul server finisce solo
          questo blob cifrato: senza la Master Password è inutilizzabile anche per noi. L'accesso al
          conto identifica la persona; la Master Password o la PassKey sbloccano le chiavi.
        </p>
        <p>
          <strong>Uso in sessione.</strong> La chiave privata decifrata vive solo nella memoria della
          scheda del browser per la durata della sessione (massimo 3 ore) e viene cancellata con
          «Blocca account», con la disconnessione o alla chiusura della pagina. In alternativa alla
          Master Password si può sbloccare con una <strong>PassKey</strong> (WebAuthn) del sistema
          operativo, che protegge il segreto tramite il chip di sicurezza del dispositivo.
        </p>
        <p>
          <strong>Rotazione e distruzione.</strong> Generare una nuova coppia sostituisce la chiave
          pubblica pubblicata: i messaggi futuri usano la nuova chiave, quelli passati restano
          leggibili solo con la chiave precedente, che va quindi conservata (vedi «Portabilità»). Con
          la cancellazione del conto il blob della chiave privata e i messaggi cifrati vengono
          eliminati e diventano matematicamente irrecuperabili.
        </p>
        <p>
          Conseguenza diretta e non aggirabile: se la Master Password viene persa, i messaggi già
          cifrati non sono recuperabili — nemmeno da noi. Non esiste alcuna chiave di riserva, di
          amministrazione o di recupero lato server.
        </p>
      </LegalSection>

      <LegalSection title="3. Threat model: cosa mitighiamo e cosa no">
        <p>
          <strong>Attacchi mitigati.</strong> Lettura dei messaggi da parte del gestore del servizio
          o di chi ottenesse una copia del database (i contenuti sono cifrati lato client);
          intercettazione in rete (TLS più cifratura applicativa); furto della sola password di
          accesso senza la Master Password; iniezione di script di terze parti (Content Security
          Policy stretta, niente CDN esterne per il codice); clickjacking, sniffing del tipo MIME e
          downgrade HTTP (HSTS); manomissione degli aggiornamenti desktop (firma Ed25519 e hash
          SHA-256 pubblicati).
        </p>
        <p>
          <strong>Attacchi NON mitigati.</strong> Un dispositivo già compromesso (keylogger, malware,
          estensioni malevole) vede il testo in chiaro dopo lo sblocco; una Master Password debole o
          riutilizzata; l'analisi dei metadati di consegna (chi scrive a chi e quando), che restano
          necessariamente visibili al server; la posta scambiata con provider esterni, che non è
          end-to-end; e — poiché il codice viene servito dal nostro dominio — un attaccante che
          controllasse il server potrebbe in teoria consegnare codice alterato a un utente specifico.
          Quest'ultimo rischio è comune a ogni webmail cifrata e si riduce usando l'app desktop, i
          cui pacchetti sono firmati e verificabili.
        </p>
      </LegalSection>

      <LegalSection title="4. Metadati che conserviamo">
        <p>
          Conserviamo solo i metadati strettamente necessari alla consegna e alla sicurezza:
          identificativi di mittente e destinatario, data e ora, dimensione del messaggio, stato di
          lettura e cartella. Non conserviamo oggetto in chiaro, corpo, allegati in chiaro, né
          cronologie di navigazione o profilazione pubblicitaria dei contenuti.
        </p>
      </LegalSection>

      <LegalSection title="5. Giurisdizione, server e logging">
        <p>
          <strong>Dove risiedono i dati.</strong> Database, archivio degli allegati cifrati e sistema
          di autenticazione sono ospitati su infrastruttura gestita nella regione
          <strong> Unione Europea — Francoforte, Germania (eu-central-1)</strong>. Il sito e le
          funzioni applicative sono serviti tramite rete di distribuzione con terminazione TLS;
          nessun contenuto in chiaro dei messaggi transita o viene memorizzato in questi passaggi.
        </p>
        <p>
          <strong>Legge applicabile.</strong> Il trattamento è soggetto al GDPR (Regolamento UE
          2016/679) e alla normativa italiana. Rispondiamo esclusivamente a richieste provenienti da
          autorità competenti secondo la legge applicabile; non possiamo consegnare contenuti dei
          messaggi perché non ne possediamo la chiave. Ciò che possiamo tecnicamente consegnare sono
          i metadati elencati al punto 4.
        </p>
        <p>
          <strong>Log.</strong> Conserviamo log tecnici di accesso e di errore (indirizzo IP, data e
          ora, tipo di richiesta, esito) per la sicurezza operativa e la difesa da abusi, per un
          massimo di <strong>30 giorni</strong>, dopodiché vengono eliminati — salvo legislazioni
          nazionali o locali più restrittive. Non correliamo i log a contenuti e non li cediamo a
          terzi per finalità commerciali. I log dei pagamenti sono conservati per il periodo previsto
          dagli obblighi fiscali.
        </p>
      </LegalSection>

      <LegalSection title="6. Portabilità: nessun lock-in">
        <p>
          Dalla propria casella è possibile esportare in qualsiasi momento tutti i messaggi
          decifrati in file <strong>.eml</strong> standard (leggibili in Thunderbird, Outlook, Apple
          Mail), insieme al backup della chiave pubblica e della chiave privata ancora cifrata con la
          Master Password. L'esportazione avviene interamente nel browser: la decifratura non passa
          dai nostri server. Se il servizio dovesse chiudere, i messaggi restano leggibili altrove.
        </p>
      </LegalSection>

      <LegalSection title="7. Posta esterna: limite dichiarato">
        <p>
          I messaggi scambiati con indirizzi non MAILCRIPTY (Gmail, Outlook e simili) non possono
          essere protetti end-to-end, perché il destinatario non possiede una chiave del nostro
          sistema. Questi messaggi sono contrassegnati nell'interfaccia con l'avviso
          <strong> «NON CIFRATA»</strong>. La protezione end-to-end vale tra caselle MAILCRIPTY e
          per i messaggi protetti condivisi tramite link e codice.
        </p>
      </LegalSection>

      <LegalSection title="8. Infrastruttura e integrità del software">
        <p>
          I pacchetti dell'app desktop pubblicati sul sito espongono il proprio hash{" "}
          <strong>SHA-256</strong>, verificabile prima dell'installazione, e gli aggiornamenti sono
          firmati con <strong>Ed25519</strong>: l'app rifiuta qualsiasi aggiornamento la cui firma
          non corrisponda alle chiavi pubbliche note.
        </p>
      </LegalSection>

      <LegalSection title="9. Stato attuale: cosa non possiamo ancora dichiarare">
        <p>
          Per onestà verso chi valuta il servizio: è pubblico e ispezionabile il{" "}
          <a href="/codice" className="text-primary hover:underline">
            modulo crittografico del client
          </a>
          , ma non l'intero codice sorgente dell'applicazione, e non è stato completato un audit di
          sicurezza indipendente di terze parti. Chi tratta dati ad altissimo rischio deve tenerne
          conto nella propria valutazione. Lo stato dei lavori è descritto nella pagina{" "}
          <a href="/sicurezza" className="text-primary hover:underline">
            Sicurezza e audit
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="10. Intelligenza artificiale — Regolamento (UE) 2024/1689">
        <p>
          <strong>Nessun addestramento.</strong> Non usiamo email, allegati, contatti o chat per
          addestrare modelli di intelligenza artificiale per finalità generali, né per costruire
          profili pubblicitari. I messaggi cifrati end-to-end arrivano ai nostri server già
          illeggibili: non possono essere analizzati da nessun sistema, nostro o di terzi.
        </p>
        <p>
          <strong>Dove usiamo sistemi di IA.</strong> In tre punti, e solo in questi:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Traduzione delle email:</strong> avviene sul dispositivo con un modello scaricato
            una sola volta; il testo non viene inviato a nessun servizio.
          </li>
          <li>
            <strong>Assistente di supporto:</strong> alla finestra di aiuto risponde un sistema di
            IA, non una persona. Riceve soltanto ciò che viene scritto in quella finestra, mai il
            contenuto della casella.
          </li>
          <li>
            <strong>Filtro antispam:</strong> la posta ordinaria in arrivo da provider esterni, che
            non è cifrata end-to-end (punto 7), viene controllata da un filtro interno. Il controllo
            aggiuntivo con modelli di IA di OpenAI e Google, tramite Lovable, è spento all'inizio e
            parte solo se lo attivi nel Filtro antispam, al solo scopo di stabilire se
            un'email è spam. Le segnalazioni «spam» e «non è spam»
            insegnano al filtro a riconoscere campagne simili.
          </li>
        </ul>
        <p>
          <strong>Trasparenza (Articolo 50).</strong> Le regole di trasparenza dell'AI Act si
          applicano dal 2 agosto 2026: chi interagisce con un sistema di IA deve esserne informato.
          Per una risposta umana è sempre disponibile{" "}
          <a href="mailto:info@mailcripty.com" className="text-primary hover:underline">
            info@mailcripty.com
          </a>
          , con risposta entro 24 ore.
        </p>
        <p>
          <strong>Nessun uso ad alto rischio.</strong> Non usiamo riconoscimento biometrico o delle
          emozioni, punteggi sulle persone, né decisioni automatizzate con effetti giuridici sugli
          utenti. Testo ufficiale consolidato:{" "}
          <a
            href="https://eur-lex.europa.eu/eli/reg/2024/1689"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            Regolamento (UE) 2024/1689 su EUR-Lex
          </a>
          . Approfondimento:{" "}
          <a
            href="/blog/ai-act-europeo-email-cifrata-addestramento-ia-2026"
            className="text-primary hover:underline"
          >
            l'AI Act spiegato a chi usa la posta
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="11. Contatti per verifiche tecniche">
        <p>
          Ricercatori, clienti e revisori possono richiedere dettagli tecnici o segnalare
          vulnerabilità scrivendo a{" "}
          <a href="mailto:security@mailcripty.com" className="text-primary hover:underline">
            security@mailcripty.com
          </a>
          . Rispondiamo alle segnalazioni di sicurezza con priorità.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
