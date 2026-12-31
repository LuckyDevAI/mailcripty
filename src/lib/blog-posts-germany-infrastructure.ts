import type { BlogPost } from "./blog-posts";

const SLUG_IT = "infrastruttura-mailcripty-germania-gateway-email-allegati-cifrati";
const SLUG_EN = "mailcripty-germany-infrastructure-email-gateway-encrypted-attachments";

export const GERMANY_INFRASTRUCTURE_POST_IT: BlogPost = {
  slug: SLUG_IT,
  lang: "it",
  alternate: SLUG_EN,
  author: "Luke Algers",
  title: "MailCripty in Germania: gateway di ricezione email e allegati cifrati a Norimberga",
  description: "Il nuovo gateway MX di prova e l’archiviazione dei nuovi allegati cifrati sono a Norimberga. Cosa cambia, cosa passa ancora da Cloudflare e perché l’invio esterno resta un servizio distinto.",
  date: "2026-12-23",
  dateLabel: "23 dicembre 2026",
  readMinutes: 6,
  takeaways: [
    "A Norimberga è operativo mx1.mailcripty.com: la ricezione è stata provata sul sottodominio mxtest, non ancora trasferita per tutto il dominio principale.",
    "I nuovi allegati cifrati sono archiviati nel bucket privato MailCripty a Norimberga; i file precedenti restano sul percorso storico.",
    "Al 23 dicembre 2026 i record MX di mailcripty.com indicano ancora Cloudflare Email Routing: non annunciamo una migrazione già completata.",
    "L’invio verso fornitori esterni continua tramite l’API email gestita di Lovable, separata dal gateway Hetzner di ricezione.",
    "TLS, cifratura degli allegati e cifratura end-to-end sono protezioni diverse: la posta SMTP ordinaria resta non E2EE.",
  ],
  sections: [
    { id: "oggi", title: "Che cosa è attivo in Germania oggi?", blocks: [
      { type: "p", text: "Il 23 dicembre 2026 MailCripty aggiunge due componenti concreti alla propria infrastruttura: un gateway autonomo di ricezione email su Hetzner Cloud e l’archiviazione dei nuovi allegati cifrati su Hetzner Object Storage. Entrambi sono collocati a Norimberga. Non si tratta del trasferimento di tutti i server MailCripty, né di un nuovo server di invio SMTP." },
      { type: "table", head: ["Componente", "Stato al 23 dicembre", "Confine della novità"], rows: [
        ["Gateway mx1.mailcripty.com", "Installato; consegna reale riuscita sul dominio di prova mxtest", "Ricezione di prova, non invio esterno"],
        ["Nuovi allegati cifrati", "Bucket privato mailcripty-vault a Norimberga", "Nuovi caricamenti; nessuna migrazione dei file storici"],
        ["MX del dominio mailcripty.com", "Ancora Cloudflare Email Routing", "Passaggio al gateway autonomo da completare"],
        ["Invio esterno", "API email gestita di Lovable", "Non trasferito sul VPS Hetzner"],
      ] },
      { type: "p", text: "Una prova reale ha confermato la ricezione via TLS, l’accettazione da parte dell’API MailCripty con risposta 200 e la conferma SMTP 250 al mittente. Per l’archiviazione sono stati verificati caricamento, lettura e cancellazione di un oggetto cifrato di prova. Questi controlli attestano i percorsi provati: non sostituiscono un audit indipendente o una verifica di tutti i casi d’uso." },
    ] },
    { id: "gateway", title: "Come funziona il gateway di ricezione?", blocks: [
      { type: "p", text: "Il server del mittente si collega a mx1.mailcripty.com. Il gateway riceve il messaggio MIME, esegue controlli di autenticazione SPF, DKIM e DMARC e lo consegna tramite HTTPS all’API di ingresso di MailCripty. La verifica DMARC può rifiutare un messaggio secondo la policy del dominio mittente; non è una garanzia assoluta contro spam o phishing." },
      { type: "p", text: "Il gateway conferma la consegna soltanto dopo l’esito positivo dell’API. Se l’API non è raggiungibile, restituisce un errore temporaneo: sarà il server mittente a poter ritentare. Non mantiene una coda di messaggi su disco. Questo riduce la persistenza locale del contenuto, ma non elimina il fatto che una normale email esterna viene trattata in chiaro durante la ricezione." },
      { type: "p", text: "Il nodo installato è il primo gateway, non una coppia di server ridondanti. Un secondo nodo MX, la verifica dei percorsi di emergenza e il cambio dei record MX principali sono passi separati da completare prima di dichiarare conclusa la migrazione." },
    ] },
    { id: "allegati", title: "Che cosa protegge il nuovo spazio per gli allegati?", blocks: [
      { type: "p", text: "Per gli allegati interni, la cifratura AES-256-GCM avviene sul dispositivo prima del caricamento. Il server conserva l’oggetto cifrato nel bucket privato a Norimberga; le credenziali S3 restano sul server e non vengono consegnate al browser. La lettura passa dai controlli di accesso di MailCripty: conoscere il nome del bucket o il riferimento di un file non autorizza il download." },
      { type: "p", text: "Per gli allegati ricevuti da un mittente SMTP esterno il percorso è diverso: il contenuto arriva al sistema di ricezione e viene cifrato lì con la chiave pubblica del destinatario prima dell’archiviazione. È protezione dopo l’ingresso, non cifratura end-to-end dal dispositivo del mittente." },
      { type: "p", text: "I vecchi allegati non vengono spostati automaticamente e continuano a essere letti dal loro archivio precedente. Inoltre, la cancellazione definitiva del messaggio non va confusa con la pulizia automatica di ogni oggetto S3: quel ciclo di pulizia richiede ancora un intervento dedicato. Non promettiamo cancellazione immediata di tutti i file archiviati." },
    ] },
    { id: "limiti", title: "TLS ed E2EE proteggono la stessa cosa?", blocks: [
      { type: "p", text: "No. TLS protegge una connessione di trasporto quando viene negoziato; non rende il messaggio illeggibile ai server che lo ricevono. Nello scambio interno MailCripty, invece, il contenuto viene cifrato sul dispositivo del mittente e decifrato su quello del destinatario. Collocare il gateway in Germania non cambia questi confini crittografici." },
      { type: "ul", items: [
        "La posta SMTP ordinaria in ingresso resta segnalata come non cifrata end-to-end. Oggetto e testo semplice vengono conservati in chiaro per quel percorso; l’HTML originale, quando conservabile, e gli allegati ricevono una protezione separata.",
        "Gli indirizzi necessari all’instradamento, gli orari e alcuni dati tecnici restano visibili ai sistemi coinvolti. Nessun cambio di datacenter elimina da solo i metadati del protocollo.",
        "L’invio esterno non passa dal nuovo MX: continua attraverso il servizio di recapito gestito. Non attribuiamo a questo servizio una localizzazione tedesca non verificata.",
        "Un gateway e un bucket in Germania non dimostrano che il sito, l’autenticazione e tutti i fornitori operino esclusivamente nell’UE. La localizzazione di due componenti non è una certificazione GDPR dell’intera piattaforma.",
      ] },
    ] },
    { id: "verifiche", title: "Come si può verificare l’instradamento senza fidarsi di uno slogan?", blocks: [
      { type: "p", text: "La verifica deve distinguere dominio principale e dominio di prova. Al 23 dicembre 2026, la query MX per mxtest.mailcripty.com restituisce mx1.mailcripty.com con priorità 10; quella per mailcripty.com restituisce ancora i nodi route1, route2 e route3 di Cloudflare. Il record A di mx1 e il PTR dell’indirizzo IP consentono di controllare la corrispondenza del nome del gateway." },
      { type: "p", text: "Gli header Received e Authentication-Results di un messaggio possono aiutare a ricostruire il percorso e l’esito dei controlli del server che li ha aggiunti. Non tutti gli header sono affidabili: quelli inseriti dal mittente possono essere falsificati. Per la verifica TLS occorre controllare anche il certificato e il nome del nodo; i soli record MX non attestano né E2EE né la posizione fisica di tutti i sistemi coinvolti." },
      { type: "p", text: "L’aggiornamento si affianca all’architettura descritta il 18 dicembre: Argon2id per la Master Password, chiavi private non esportabili dopo lo sblocco e messaggi interni legati alla chiave del destinatario. Sono protezioni complementari, non una giustificazione per omettere i limiti della posta esterna." },
      { type: "articles", items: [
        { slug: "architettura-sicurezza-mailcripty-argon2id-chiavi-non-esportabili-e2ee", text: "Architettura di sicurezza: parametri dichiarati e limiti dell’E2EE" },
        { slug: "privacy-email-grandi-patrimoni-guida-2026", text: "Privacy delle email: metadati e giurisdizione" },
        { slug: "sicurezza-informazioni-aziendali", text: "Sicurezza delle informazioni aziendali" },
      ] },
    ] },
  ],
  faq: [
    { q: "Tutta la posta MailCripty arriva già direttamente su Hetzner?", a: "No. Il gateway è operativo sul dominio di prova mxtest. Al 23 dicembre 2026 gli MX del dominio principale mailcripty.com indicano ancora Cloudflare Email Routing." },
    { q: "MailCripty invia le email esterne dal server tedesco?", a: "No. mx1 è un gateway di ricezione. L’invio esterno usa ancora l’API email gestita di Lovable." },
    { q: "Le email ricevute da Gmail diventano end-to-end cifrate?", a: "No. La ricezione SMTP ordinaria non è E2EE. L’HTML originale e gli allegati possono essere protetti dopo l’ingresso, ma il messaggio esterno mantiene il suo stato non E2EE." },
    { q: "Gli allegati già esistenti sono stati spostati a Norimberga?", a: "No. Il nuovo archivio riguarda i nuovi allegati cifrati; i precedenti restano accessibili dal percorso storico." },
    { q: "Un datacenter in Germania garantisce da solo la conformità GDPR?", a: "No. Servono anche valutazioni sui ruoli, i contratti, le finalità, gli accessi, la conservazione e tutti i fornitori coinvolti. La posizione di un gateway e di un bucket non certifica l’intero servizio." },
  ],
  checklist: { title: "Checklist: verificare una novità infrastrutturale", items: [
    "Distinguere ricezione, invio, applicazione web e archiviazione: non sono lo stesso servizio.",
    "Confrontare i record MX del dominio principale con quelli del dominio di prova.",
    "Verificare TLS e autenticazione del mittente senza confonderli con E2EE.",
    "Controllare quali file sono nuovi e quali restano nell’archivio storico.",
    "Chiedere quali passaggi restano da completare: ridondanza, migrazione MX e ciclo di cancellazione.",
  ] },
};

export const GERMANY_INFRASTRUCTURE_POST_EN: BlogPost = {
  slug: SLUG_EN,
  lang: "en",
  alternate: SLUG_IT,
  author: "Luke Algers",
  title: "MailCripty in Germany: inbound email gateway and encrypted attachments in Nuremberg",
  description: "Our new test MX gateway and storage for new encrypted attachments are in Nuremberg. What changes, what still passes through Cloudflare, and why outbound delivery remains a separate service.",
  date: "2026-12-23",
  dateLabel: "December 23, 2026",
  readMinutes: 6,
  takeaways: [
    "mx1.mailcripty.com is operational in Nuremberg: reception has been tested on the mxtest subdomain, not yet migrated for the entire primary domain.",
    "New encrypted attachments are stored in MailCripty’s private bucket in Nuremberg; earlier files remain on their legacy storage path.",
    "As of December 23, 2026, the MX records for mailcripty.com still point to Cloudflare Email Routing: we are not announcing a completed migration.",
    "Outbound email to external providers still uses Lovable’s managed email API, separate from the Hetzner inbound gateway.",
    "TLS, attachment encryption and end-to-end encryption provide different protections: ordinary SMTP email remains non-E2EE.",
  ],
  sections: [
    { id: "today", title: "What is running in Germany today?", blocks: [
      { type: "p", text: "On December 23, 2026, MailCripty adds two concrete components to its infrastructure: an independent inbound email gateway on Hetzner Cloud and storage for new encrypted attachments on Hetzner Object Storage. Both are located in Nuremberg. This is not a migration of every MailCripty server, nor the launch of an outbound SMTP server." },
      { type: "table", head: ["Component", "Status on December 23", "Scope of the change"], rows: [
        ["mx1.mailcripty.com gateway", "Installed; real delivery succeeded on the mxtest domain", "Test reception, not outbound delivery"],
        ["New encrypted attachments", "Private mailcripty-vault bucket in Nuremberg", "New uploads; no migration of legacy files"],
        ["MX records for mailcripty.com", "Still Cloudflare Email Routing", "Migration to the independent gateway remains to be completed"],
        ["Outbound email", "Lovable’s managed email API", "Not moved to the Hetzner VPS"],
      ] },
      { type: "p", text: "A real test confirmed reception over TLS, acceptance by MailCripty’s API with a 200 response, and an SMTP 250 confirmation to the sending server. Storage was tested by uploading, reading and deleting an encrypted test object. These checks establish the paths exercised: they do not replace an independent audit or verification of every use case." },
    ] },
    { id: "gateway", title: "How does the inbound gateway work?", blocks: [
      { type: "p", text: "The sending server connects to mx1.mailcripty.com. The gateway receives the MIME message, performs SPF, DKIM and DMARC authentication checks, and delivers it over HTTPS to MailCripty’s inbound API. DMARC verification can reject a message according to the sending domain’s policy; it is not an absolute guarantee against spam or phishing." },
      { type: "p", text: "The gateway confirms delivery only after the API reports success. If the API is unreachable, it returns a temporary error, allowing the sending server to retry. It does not maintain a message queue on disk. This reduces local content persistence, but does not remove the fact that ordinary external email is processed in plaintext during reception." },
      { type: "p", text: "The installed node is the first gateway, not a redundant pair of servers. A second MX node, fallback-path checks and the change to the primary MX records are separate steps to complete before declaring the migration finished." },
    ] },
    { id: "attachments", title: "What does the new attachment storage protect?", blocks: [
      { type: "p", text: "For internal attachments, AES-256-GCM encryption takes place on the device before upload. The server stores the encrypted object in the private Nuremberg bucket; S3 credentials remain on the server and are not delivered to the browser. Reading goes through MailCripty’s access checks: knowing a bucket name or a file reference does not authorize a download." },
      { type: "p", text: "Attachments received from an external SMTP sender follow a different path: their content reaches the receiving system and is encrypted there with the recipient’s public key before storage. This is protection after reception, not end-to-end encryption from the sender’s device." },
      { type: "p", text: "Older attachments are not moved automatically and remain readable from their previous storage location. Also, permanent message deletion must not be confused with automatic cleanup of every S3 object: that cleanup lifecycle still needs dedicated work. We do not promise immediate deletion of every stored file." },
    ] },
    { id: "limits", title: "Do TLS and E2EE protect the same thing?", blocks: [
      { type: "p", text: "No. TLS protects a transport connection when negotiated; it does not make a message unreadable to the servers receiving it. In internal MailCripty exchanges, content is instead encrypted on the sender’s device and decrypted on the recipient’s. Locating the gateway in Germany does not change these cryptographic boundaries." },
      { type: "ul", items: [
        "Ordinary inbound SMTP email remains labelled as not end-to-end encrypted. Its subject and plain-text body are stored in plaintext on this path; original HTML, when it can be preserved, and attachments receive separate protection.",
        "Addresses needed for routing, timestamps and some technical data remain visible to the systems involved. Changing datacenters does not by itself remove protocol metadata.",
        "Outbound email does not pass through the new MX: it still uses the managed delivery service. We do not attribute an unverified German location to that service.",
        "A gateway and a bucket in Germany do not establish that the website, authentication and every provider operate exclusively in the EU. Locating two components there is not GDPR certification of the entire platform.",
      ] },
    ] },
    { id: "verification", title: "How can routing be checked without relying on a slogan?", blocks: [
      { type: "p", text: "Verification must distinguish the primary domain from the test domain. As of December 23, 2026, the MX query for mxtest.mailcripty.com returns mx1.mailcripty.com with priority 10; the query for mailcripty.com still returns Cloudflare’s route1, route2 and route3 nodes. The A record for mx1 and the IP address’s PTR record allow the gateway’s naming correspondence to be checked." },
      { type: "p", text: "A message’s Received and Authentication-Results headers can help reconstruct its path and the checks performed by the server adding them. Not every header is trustworthy: sender-supplied headers can be forged. TLS verification also requires checking the certificate and node name; MX records alone establish neither E2EE nor the physical location of every system involved." },
      { type: "p", text: "This update complements the architecture described on December 18: Argon2id for the Master Password, non-exportable private keys after unlocking, and internal messages bound to the recipient’s key. These are complementary protections, not a reason to omit the limits of external email." },
      { type: "articles", items: [
        { slug: "mailcripty-security-architecture-argon2id-non-exportable-keys-e2ee", text: "Security architecture: declared parameters and E2EE limits" },
        { slug: "email-privacy-for-high-net-worth-individuals-a-2026-guide", text: "Email privacy: metadata and jurisdiction" },
        { slug: "corporate-information-security-protecting-assets-2026", text: "Corporate information security" },
      ] },
    ] },
  ],
  faq: [
    { q: "Does all MailCripty email already arrive directly at Hetzner?", a: "No. The gateway is operational on the mxtest domain. As of December 23, 2026, the primary mailcripty.com domain’s MX records still point to Cloudflare Email Routing." },
    { q: "Does MailCripty send external email from the German server?", a: "No. mx1 is an inbound gateway. Outbound email still uses Lovable’s managed email API." },
    { q: "Do emails received from Gmail become end-to-end encrypted?", a: "No. Ordinary SMTP reception is not E2EE. Original HTML and attachments can be protected after reception, but the external message retains its non-E2EE status." },
    { q: "Have existing attachments been moved to Nuremberg?", a: "No. The new storage applies to new encrypted attachments; earlier ones remain accessible through their legacy path." },
    { q: "Does a German datacenter alone guarantee GDPR compliance?", a: "No. Roles, contracts, purposes, access, retention and every provider involved also need assessment. The location of a gateway and a bucket does not certify the entire service." },
  ],
  checklist: { title: "Checklist: verify an infrastructure update", items: [
    "Distinguish reception, sending, the web application and storage: they are not the same service.",
    "Compare the primary domain’s MX records with those of the test domain.",
    "Verify TLS and sender authentication without confusing them with E2EE.",
    "Check which files are new and which remain in legacy storage.",
    "Ask which steps are still outstanding: redundancy, MX migration and the deletion lifecycle.",
  ] },
};