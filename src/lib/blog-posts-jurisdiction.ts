import type { BlogPost } from "./blog-posts";

const SLUG_IT = "privacy-crittografia-germania-svizzera-confronto-giurisdizione";
const SLUG_EN = "privacy-encryption-germany-switzerland-jurisdiction-comparison";

export const JURISDICTION_POST_IT: BlogPost = {
  slug: SLUG_IT,
  lang: "it",
  alternate: SLUG_EN,
  author: "Luke Algers",
  title: "Privacy e crittografia: Germania e Svizzera a confronto per la protezione delle email",
  description: "GDPR tedesco o legge federale svizzera? Rogatorie, metadati, obblighi legali e perché la cifratura zero-knowledge protegge oltre i confini geografici del server.",
  date: "2027-01-07T00:10:00Z",
  dateLabel: "7 gennaio 2027",
  readMinutes: 7,
  takeaways: [
    "La Germania applica il GDPR insieme alla legge federale BDSG; la Svizzera applica la propria legge federale sulla protezione dei dati (LPD), entrata in vigore nella versione revisionata nel 2023.",
    "Le richieste delle autorità seguono procedure diverse: nella cooperazione europea esistono strumenti comuni, mentre verso la Svizzera possono essere necessarie rogatorie e verifiche secondo la legge svizzera.",
    "Nessuna delle due giurisdizioni rende automaticamente immune un servizio dalle richieste legali; possono essere oggetto di disclosure anche dati cifrati, metadati e informazioni sull'account.",
    "La cifratura end-to-end non elimina i metadati e non trasforma una normale email SMTP esterna in una comunicazione E2EE.",
    "La protezione più concreta nasce dalla combinazione tra giurisdizione, minimizzazione dei dati e chiavi che il fornitore non possiede.",
  ],
  sections: [
    {
      id: "quadro",
      title: "Germania e Svizzera applicano le stesse regole sulla privacy?",
      blocks: [
        { type: "p", text: "No. Entrambi i Paesi tutelano seriamente i dati personali, ma lo fanno con quadri giuridici differenti. La Germania è uno Stato membro dell'Unione europea: si applicano il regolamento generale sulla protezione dei dati (GDPR), la legge federale tedesca BDSG e le norme speciali nazionali ed europee. La Svizzera non appartiene all'UE e applica la legge federale sulla protezione dei dati (LPD), la cui versione revisionata è entrata in vigore il 1° settembre 2023." },
        { type: "p", text: "La conseguenza pratica non è che uno dei due sistemi sia sempre più sicuro. Cambiano autorità competenti, strumenti di cooperazione, sanzioni e alcune procedure. Per valutare un servizio email occorre quindi guardare al fornitore nel suo insieme: sede legale, datacenter, subfornitori, conservazione dei log e capacità tecnica di accedere ai contenuti." },
        {
          type: "table",
          head: ["Aspetto", "Germania", "Svizzera"],
          rows: [
            ["Quadro principale", "GDPR, BDSG e norme speciali applicabili", "LPD federale e norme settoriali applicabili"],
            ["Autorità di protezione dei dati", "BfDI e autorità dei Länder, secondo il caso", "Incaricato federale della protezione dei dati e della trasparenza (IFPDT)"],
            ["Sistema sanzionatorio", "Il GDPR prevede anche sanzioni amministrative fino a 20 milioni di euro o al 4% del fatturato mondiale annuo, nei casi più gravi", "La LPD prevede, per determinate violazioni intenzionali, sanzioni penali verso le persone responsabili; non replica lo stesso modello di multe proporzionali al fatturato"],
            ["Cooperazione tra autorità", "Strumenti europei e procedure di cooperazione tra Stati membri", "Assistenza giudiziaria e amministrativa secondo trattati, legge svizzera e garanzie nazionali"],
          ],
        },
        { type: "p", text: "Le fonti primarie da consultare sono il regolamento (UE) 2016/679, il testo vigente del BDSG, la LPD svizzera e le indicazioni delle autorità competenti. Questo articolo offre un confronto divulgativo, non una consulenza legale per un caso concreto." },
      ],
    },
    {
      id: "autorita",
      title: "Che cosa cambia quando un'autorità chiede i dati?",
      blocks: [
        { type: "p", text: "Una richiesta legittima non si traduce automaticamente nella consegna di ogni informazione. L'autorità deve avere competenza, base giuridica e un provvedimento valido; il destinatario della richiesta deve verificare ambito, proporzionalità e dati effettivamente disponibili. Questo vale sia in Germania sia in Svizzera." },
        { type: "p", text: "All'interno dell'Unione europea la cooperazione giudiziaria può utilizzare strumenti comuni, come l'ordine europeo di indagine penale nei casi previsti. Per una richiesta diretta alla Svizzera da parte di uno Stato estero può invece essere necessaria una procedura di assistenza giudiziaria o amministrativa, con valutazione secondo la legge svizzera. Non è corretto descrivere la Svizzera come un territorio in cui le richieste straniere sono impossibili: sono semplicemente soggette a un percorso giuridico proprio." },
        { type: "p", text: "Anche un fornitore che non possiede le chiavi private può dover consegnare ciò che conserva: dati cifrati, informazioni sull'account, record di pagamento, metadati disponibili o log previsti dalla legge e dalle proprie politiche. La cifratura riduce la quantità di contenuto leggibile che il fornitore può fornire, ma non cancella gli obblighi giuridici né garantisce anonimato." },
      ],
    },
    {
      id: "crittografia",
      title: "Una legge può obbligare il fornitore a rompere la crittografia?",
      blocks: [
        { type: "p", text: "Non esiste una regola generale per cui ogni servizio email tedesco o svizzero debba installare una backdoor. Gli obblighi concreti dipendono dalla norma applicabile, dalla qualificazione del servizio e dal provvedimento specifico. Anche le vicende giudiziarie che hanno riguardato servizi di comunicazione cifrata non possono essere lette come un'esenzione universale per qualsiasi fornitore." },
        { type: "p", text: "In Germania la giurisprudenza costituzionale riconosce la tutela della riservatezza e dell'integrità dei sistemi informatici; in Svizzera la LPD e le altre norme federali stabiliscono diritti e obblighi distinti da quelli dell'UE. Nessuna di queste garanzie significa che un giudice non possa mai emettere un ordine di accesso o conservazione nei casi previsti." },
        { type: "p", text: "Il punto tecnico decisivo è diverso: se il fornitore non possiede la chiave privata necessaria, non può decifrare un contenuto end-to-end semplicemente perché gli viene ordinato. Può eventualmente consegnare il ciphertext e gli altri dati disponibili. Questa è una limitazione tecnica delle informazioni consegnabili, non un'immunità dalla legge." },
      ],
    },
    {
      id: "metadati",
      title: "Che cosa resta visibile anche con la cifratura end-to-end?",
      blocks: [
        { type: "p", text: "La cifratura del contenuto non equivale alla scomparsa di ogni traccia. Per recapitare una email servono informazioni di instradamento e gestione tecnica. A seconda del percorso e delle impostazioni possono restare disponibili indirizzi del mittente e del destinatario, orari, dimensioni, identificativi tecnici, dati di accesso o informazioni necessarie alla prevenzione degli abusi." },
        {
          type: "table",
          head: ["Elemento", "Cosa può proteggere l'E2EE", "Cosa va valutato separatamente"],
          rows: [
            ["Contenuto interno cifrato", "Il fornitore non possiede le chiavi per leggerlo", "Dispositivi compromessi e destinatario autorizzato"],
            ["Metadati", "Non sono necessariamente nascosti dalla cifratura del contenuto", "Politiche di conservazione, log e obblighi legali"],
            ["Email SMTP esterna ordinaria", "Non diventa retroattivamente E2EE perché viene protetta dopo la ricezione", "Server mittenti, transito e trattamento in ingresso"],
            ["Backup e ripristino", "Le chiavi restano sotto il controllo dell'utente", "Custodia del Recovery Kit e continuità operativa"],
          ],
        },
        { type: "p", text: "Per questo è utile distinguere TLS, cifratura a riposo ed E2EE. TLS protegge una connessione; la cifratura a riposo protegge i dati archiviati; l'E2EE impedisce al fornitore di leggere i contenuti coperti quando le chiavi restano esclusivamente agli utenti. Sono protezioni complementari, non sinonimi." },
      ],
    },
    {
      id: "mailcripty",
      title: "Che cosa protegge concretamente l'architettura di MailCripty?",
      blocks: [
        { type: "p", text: "Nei messaggi interni cifrati MailCripty unisce i dati del messaggio e li cifra sul dispositivo prima del caricamento. La cifratura del contenuto usa AES-256-GCM; la chiave simmetrica viene protetta per il destinatario con RSA-OAEP. La Master Password protegge l'accesso alle chiavi con derivazione Argon2id e, dopo lo sblocco, la chiave privata usata dal browser è impostata come non esportabile." },
        { type: "p", text: "Il risultato è che il servizio conserva blocchi cifrati e i metadati necessari al funzionamento, non le chiavi private degli utenti. In caso di richiesta legale o di compromissione del solo archivio, il contenuto coperto da questo schema resta illeggibile senza le chiavi corrette. Nessun amministratore di MailCripty può recuperare una Master Password dimenticata: per questo il Recovery Kit personale deve essere conservato offline." },
        { type: "p", text: "La componente tedesca documentata comprende il gateway di ricezione mx1 e lo spazio per i nuovi allegati cifrati a Norimberga. Questa localizzazione non dimostra che ogni servizio collegato operi esclusivamente in Germania o nell'UE, e non costituisce da sola una certificazione GDPR. Anche l'invio esterno e la posta SMTP ordinaria hanno confini tecnici distinti." },
        { type: "p", text: "In particolare, una email esterna ricevuta senza E2EE non diventa end-to-end cifrata dopo l'arrivo. Eventuali protezioni applicate alla conservazione riducono l'esposizione successiva, ma non cancellano il fatto che il messaggio è stato trattato dal percorso di ricezione. La valutazione della privacy deve quindi comprendere sia il contenuto sia il viaggio compiuto prima della consegna." },
      ],
    },
    {
      id: "scelta",
      title: "Come scegliere tra una giurisdizione tedesca e una svizzera?",
      blocks: [
        { type: "p", text: "La scelta non dovrebbe partire da una classifica astratta tra Paesi. Per un'azienda o un professionista contano le controparti coinvolte, la sede del fornitore, i trasferimenti internazionali, i contratti, i tempi di conservazione e le conseguenze pratiche di una richiesta legittima. Un datacenter in Svizzera non elimina gli obblighi europei quando questi sono applicabili; un datacenter tedesco non rende automaticamente un servizio conforme o non conforme." },
        { type: "ul", items: [
          "Verifica chi può decifrare i contenuti e dove vengono generate le chiavi.",
          "Chiedi quali metadati vengono conservati, per quanto tempo e per quali finalità.",
          "Controlla sede legale, subfornitori e trasferimenti, non soltanto la posizione del singolo server.",
          "Distingui i messaggi interni E2EE dalla posta esterna ordinaria e dalle cassette sicure con accesso protetto.",
          "Per decisioni vincolanti, fai valutare il caso da un legale che conosca le giurisdizioni e il settore interessati.",
        ] },
        {
          type: "articles",
          items: [
            { slug: "infrastruttura-mailcripty-germania-gateway-email-allegati-cifrati", text: "Infrastruttura MailCripty in Germania: gateway e allegati cifrati" },
            { slug: "privacy-email-grandi-patrimoni-guida-2026", text: "Privacy delle email: metadati, giurisdizione e protezione dei contenuti" },
            { slug: "architettura-sicurezza-mailcripty-argon2id-chiavi-non-esportabili-e2ee", text: "Architettura di sicurezza MailCripty e limiti dell'E2EE" },
          ],
        },
      ],
    },
  ],
  faq: [
    { q: "La Svizzera offre una protezione della privacy superiore alla Germania?", a: "Non in modo assoluto. La Svizzera ha un quadro sovrano separato dall'UE; la Germania combina GDPR, BDSG e garanzie costituzionali. La protezione effettiva dipende dal fornitore, dai dati conservati, dalle procedure applicabili e dall'architettura tecnica." },
    { q: "Un giudice svizzero o tedesco può ordinare la decifratura di un'email MailCripty?", a: "Un'autorità può emettere i provvedimenti previsti dalla legge, ma MailCripty non può fornire in chiaro un contenuto E2EE che non è tecnicamente in grado di decifrare. Possono comunque essere richiesti i dati cifrati e gli altri dati disponibili." },
    { q: "Quali dati possono essere richiesti dalle autorità?", a: "Dipende dal provvedimento e da ciò che il servizio conserva: possono rientrare ciphertext, informazioni sull'account, metadati, log o record amministrativi. L'E2EE protegge il contenuto coperto, non rende inesistenti tutti gli altri dati." },
    { q: "I server MailCripty in Germania sono automaticamente conformi al GDPR?", a: "No. La localizzazione di un gateway o di un archivio è soltanto un elemento. La conformità richiede anche ruoli, contratti, finalità, sicurezza, conservazione e gestione corretta di tutti i fornitori coinvolti." },
    { q: "Spostare un server in Svizzera rende tutte le email end-to-end cifrate?", a: "No. La posizione geografica non cambia il protocollo con cui un messaggio è stato inviato. Una normale email SMTP esterna resta non E2EE; la cifratura dopo la ricezione protegge la conservazione, non il percorso già compiuto." },
  ],
  checklist: {
    title: "Checklist: valutare privacy, giurisdizione e crittografia",
    items: [
      "Verificare dove vengono generate e conservate le chiavi crittografiche: sul dispositivo o sul server.",
      "Esaminare conservazione di log, metadati, dati amministrativi e record di pagamento.",
      "Distinguere TLS, cifratura a riposo ed E2EE zero-knowledge.",
      "Mappare sede legale, datacenter, subfornitori e trasferimenti internazionali.",
      "Distinguere i contenuti realmente cifrati dalla posta SMTP esterna ordinaria.",
      "Rivolgersi a un legale per valutare richieste, obblighi settoriali e casi concreti.",
    ],
  },
};

export const JURISDICTION_POST_EN: BlogPost = {
  slug: SLUG_EN,
  lang: "en",
  alternate: SLUG_IT,
  author: "Luke Algers",
  title: "Privacy and encryption: Germany and Switzerland compared for email protection",
  description: "German GDPR or Swiss federal data protection law? Legal assistance, metadata, encryption duties and why zero-knowledge encryption protects beyond server geography.",
  date: "2027-01-07T00:10:00Z",
  dateLabel: "January 7, 2027",
  readMinutes: 7,
  takeaways: [
    "Germany applies the GDPR together with the federal BDSG; Switzerland applies its own Federal Act on Data Protection (FADP), whose revised version entered into force in 2023.",
    "Authority requests follow different procedures: European cooperation uses shared instruments, while requests involving Switzerland may require mutual legal assistance and review under Swiss law.",
    "Neither jurisdiction automatically makes a service immune from lawful requests; ciphertext, metadata and account information may also be subject to disclosure.",
    "End-to-end encryption does not remove metadata and does not turn ordinary external SMTP email into an E2EE communication.",
    "The strongest protection combines jurisdiction, data minimisation and encryption keys that the provider does not possess.",
  ],
  sections: [
    {
      id: "framework",
      title: "Do Germany and Switzerland apply the same privacy rules?",
      blocks: [
        { type: "p", text: "No. Both countries take personal-data protection seriously, but they use different legal frameworks. Germany is an EU member state: the General Data Protection Regulation (GDPR), the German Federal Data Protection Act (BDSG), and applicable national and European sectoral rules apply. Switzerland is outside the EU and applies the Federal Act on Data Protection (FADP), whose revised version entered into force on September 1, 2023." },
        { type: "p", text: "The practical conclusion is not that one system is always more secure. Competent authorities, cooperation tools, sanctions and some procedures differ. Evaluating an email service therefore requires looking at the provider as a whole: legal establishment, datacenters, subprocessors, log retention and technical ability to access content." },
        {
          type: "table",
          head: ["Aspect", "Germany", "Switzerland"],
          rows: [
            ["Main framework", "GDPR, BDSG and applicable sectoral rules", "Federal FADP and applicable sectoral rules"],
            ["Data protection authorities", "BfDI and state authorities, depending on the case", "Federal Data Protection and Information Commissioner (FDPIC)"],
            ["Sanctions", "In the most serious cases, the GDPR provides for administrative fines of up to €20 million or 4% of worldwide annual turnover", "The FADP provides criminal sanctions for certain intentional violations against responsible individuals; it does not replicate the same turnover-based fine model"],
            ["Authority cooperation", "European instruments and cooperation procedures between member states", "Judicial and administrative assistance under treaties, Swiss law and national safeguards"],
          ],
        },
        { type: "p", text: "Primary sources include Regulation (EU) 2016/679, the current BDSG text, the Swiss FADP and guidance from the competent authorities. This article is an informational comparison, not legal advice for a specific case." },
      ],
    },
    {
      id: "authorities",
      title: "What changes when an authority requests data?",
      blocks: [
        { type: "p", text: "A lawful request does not automatically mean handing over every piece of information. The authority must have competence, a legal basis and a valid order; the recipient must assess scope, proportionality and the data actually available. This applies in both Germany and Switzerland." },
        { type: "p", text: "Within the European Union, judicial cooperation can use shared instruments such as the European Investigation Order in the cases for which it is provided. A request from a foreign state directed to Switzerland may instead require judicial or administrative assistance, with review under Swiss law. It would be inaccurate to describe Switzerland as a place where foreign requests are impossible: they are subject to their own legal process." },
        { type: "p", text: "Even a provider that does not hold users' private keys may have to disclose what it stores: ciphertext, account information, payment records, available metadata or logs required by law and its policies. Encryption reduces the amount of readable content a provider can supply, but it does not remove legal obligations or guarantee anonymity." },
      ],
    },
    {
      id: "encryption",
      title: "Can the law require a provider to break encryption?",
      blocks: [
        { type: "p", text: "There is no general rule that every German or Swiss email service must install a backdoor. Concrete duties depend on the applicable law, the legal classification of the service and the specific order. Court cases involving encrypted communication services cannot be read as a universal exemption for every provider." },
        { type: "p", text: "In Germany, constitutional case law recognises protection for the confidentiality and integrity of information-technology systems; in Switzerland, the FADP and other federal rules establish rights and duties distinct from those of the EU. None of these safeguards means that a court can never issue an access or preservation order in cases provided by law." },
        { type: "p", text: "The decisive technical point is different: if the provider does not hold the private key required, it cannot decrypt end-to-end encrypted content simply because it is ordered to do so. It may still have to disclose ciphertext and other available data. This is a technical limitation on what can be produced, not immunity from the law." },
      ],
    },
    {
      id: "metadata",
      title: "What remains visible even with end-to-end encryption?",
      blocks: [
        { type: "p", text: "Encrypting content does not make every trace disappear. Delivering email requires routing and technical-management information. Depending on the path and configuration, sender and recipient addresses, timestamps, sizes, technical identifiers, access data or information needed for abuse prevention may remain available." },
        {
          type: "table",
          head: ["Element", "What E2EE can protect", "What requires separate assessment"],
          rows: [
            ["Encrypted internal content", "The provider does not hold the keys needed to read it", "Compromised devices and the authorised recipient"],
            ["Metadata", "Content encryption does not necessarily hide it", "Retention policies, logs and legal obligations"],
            ["Ordinary external SMTP email", "It does not become retroactively E2EE because it is protected after reception", "Sending servers, transit and inbound processing"],
            ["Backup and recovery", "Keys remain under the user's control", "Recovery Kit custody and business continuity"],
          ],
        },
        { type: "p", text: "This is why TLS, encryption at rest and E2EE must be distinguished. TLS protects a connection; encryption at rest protects stored data; E2EE prevents the provider from reading covered content when keys remain exclusively with users. They are complementary protections, not synonyms." },
      ],
    },
    {
      id: "mailcripty",
      title: "What does MailCripty's architecture actually protect?",
      blocks: [
        { type: "p", text: "For encrypted internal messages, MailCripty combines the message data and encrypts it on the device before upload. Content encryption uses AES-256-GCM; the symmetric key is protected for the recipient with RSA-OAEP. The Master Password protects access to keys through Argon2id derivation and, after unlocking, the private key used by the browser is configured as non-exportable." },
        { type: "p", text: "As a result, the service stores encrypted blocks and the metadata needed for operation, not users' private keys. In the event of a lawful request or compromise of the storage layer alone, content covered by this scheme remains unreadable without the correct keys. No MailCripty administrator can recover a forgotten Master Password, which is why the personal Recovery Kit must be kept offline." },
        { type: "p", text: "The documented German component includes the mx1 inbound gateway and storage for new encrypted attachments in Nuremberg. This location does not establish that every connected service operates exclusively in Germany or the EU, and it is not by itself a GDPR certification. Outbound delivery and ordinary SMTP email also have distinct technical boundaries." },
        { type: "p", text: "In particular, an external email received without E2EE does not become end-to-end encrypted after arrival. Protections applied during storage can reduce subsequent exposure, but they do not erase the fact that the message was processed by the receiving path. A privacy assessment must therefore cover both the content and the journey taken before delivery." },
      ],
    },
    {
      id: "choice",
      title: "How should you choose between German and Swiss jurisdiction?",
      blocks: [
        { type: "p", text: "The choice should not start with an abstract ranking between countries. For a business or professional, relevant factors include the counterparties involved, the provider's legal establishment, international transfers, contracts, retention periods and the practical consequences of a lawful request. A Swiss datacenter does not remove European obligations when they apply; a German datacenter does not automatically make a service compliant or non-compliant." },
        { type: "ul", items: [
          "Check who can decrypt content and where encryption keys are generated.",
          "Ask which metadata is retained, for how long and for which purposes.",
          "Review legal establishment, subprocessors and transfers, not just the location of one server.",
          "Distinguish internal E2EE messages from ordinary external email and protected-access secure vaults.",
          "For binding decisions, have the case assessed by a lawyer familiar with the relevant jurisdictions and sector.",
        ] },
        {
          type: "articles",
          items: [
            { slug: "mailcripty-germany-infrastructure-email-gateway-encrypted-attachments", text: "MailCripty's German infrastructure: gateway and encrypted attachments" },
            { slug: "email-privacy-for-high-net-worth-individuals-a-2026-guide", text: "Email privacy: metadata, jurisdiction and content protection" },
            { slug: "mailcripty-security-architecture-argon2id-non-exportable-keys-e2ee", text: "MailCripty's security architecture and E2EE limits" },
          ],
        },
      ],
    },
  ],
  faq: [
    { q: "Does Switzerland offer stronger privacy protection than Germany?", a: "Not in absolute terms. Switzerland has a sovereign framework separate from the EU; Germany combines the GDPR, BDSG and constitutional safeguards. Actual protection depends on the provider, retained data, applicable procedures and technical architecture." },
    { q: "Can a Swiss or German judge order the decryption of a MailCripty email?", a: "An authority can issue orders provided by law, but MailCripty cannot supply plaintext E2EE content that it is technically unable to decrypt. Ciphertext and other available data may still be requested." },
    { q: "What data can authorities request?", a: "It depends on the order and what the service retains: ciphertext, account information, metadata, logs or administrative records may be included. E2EE protects covered content; it does not make every other record non-existent." },
    { q: "Are MailCripty's German servers automatically GDPR compliant?", a: "No. The location of a gateway or storage system is only one element. Compliance also requires appropriate roles, contracts, purposes, security, retention and management of every provider involved." },
    { q: "Does moving a server to Switzerland make all email end-to-end encrypted?", a: "No. Geographic location does not change the protocol used to send a message. Ordinary external SMTP email remains non-E2EE; encryption after reception protects storage, not the journey already completed." },
  ],
  checklist: {
    title: "Checklist: assess privacy, jurisdiction and encryption",
    items: [
      "Verify where encryption keys are generated and stored: on the device or on the server.",
      "Review retention of logs, metadata, administrative data and payment records.",
      "Distinguish TLS, encryption at rest and zero-knowledge E2EE.",
      "Map legal establishment, datacenters, subprocessors and international transfers.",
      "Separate genuinely encrypted content from ordinary external SMTP email.",
      "Consult a lawyer about requests, sector-specific duties and concrete cases.",
    ],
  },
};
