import type { BlogPost } from "./blog-posts";

const TABLE_HEAD_EN = ["Provider", "Encryption type", "Free storage", "Best for"];
const TABLE_ROWS_EN = [
  ["Proton", "PGP end-to-end", "Check vendor for current limit", "General professional use"],
  ["Tuta", "AES/RSA end-to-end", "Check vendor for current limit", "Metadata privacy"],
  ["Mailfence", "OpenPGP", "Check vendor for current limit", "Interoperability"],
  ["StartMail", "PGP / aliases", "Subscription only (check vendor)", "Identity protection"],
  ["Mailbox.org", "PGP / secure office", "Paid only (check vendor)", "Team productivity"],
];

export const PROVIDER_POST_EN: BlogPost = {
  slug: "choosing-the-best-encrypted-email-provider-in-2026",
  lang: "en",
  alternate: "scegliere-il-miglior-provider-email-cifrata-2026",
  author: "Luke Algers",
  title: "Choosing the Best Encrypted Email Provider in 2026",
  description:
    "How to pick an encrypted email provider in 2026: zero-knowledge architecture, AES-256-GCM and RSA-OAEP, storage limits, real costs, Master Password recovery and enterprise requirements.",
  date: "2026-11-05",
  dateLabel: "November 5, 2026",
  readMinutes: 12,
  takeaways: [
    "Prioritize zero-knowledge architecture so that only you hold the keys to your sensitive documents.",
    "Check cryptographic standards such as AES-256-GCM and RSA-OAEP 2048 to meet corporate compliance.",
    "Prefer providers with dedicated desktop apps to reduce the risks of browser-only cryptography.",
    "Evaluate storage limits and alias availability before relying on a free tier for business use.",
  ],
  sections: [
    {
      id: "mailcripty",
      title: "MailCripty: verifiable zero-knowledge security",
      blocks: [
        { type: "p", text: "TLS protects messages in transit, but it still lets the provider read and index your inbox at rest. A real encrypted email provider uses end-to-end encryption: the content is readable only by sender and recipient, and the provider has no technical means to decrypt it, even under legal compulsion." },
        { type: "p", text: "MailCripty applies end-to-end encryption by default, with no settings to configure. Its cryptographic module encrypts emails and attachments on your device before they reach the server, so contracts, invoices and billing data cannot be read or profiled by the provider." },
        { type: "p", text: "The way the encryption works is publicly documented on the MailCripty code page, so technical teams can verify the process instead of trusting marketing claims. Before choosing a plan, check storage and the number of users you need, and confirm current prices on the official plans page." },
      ],
    },
    {
      id: "shortlist",
      title: "The 2026 shortlist of secure email alternatives",
      blocks: [
        { type: "p", text: "Proton offers the most mature ecosystem of integrated privacy tools, with encrypted calendar and cloud storage. Higher capacity and the most useful features are reserved for paid tiers." },
        { type: "p", text: "Tuta encrypts as much metadata as possible, including subject lines, with a minimal interface. It does not support standard IMAP/SMTP, so it is not suited to users of Outlook or Apple Mail." },
        { type: "p", text: "Mailfence offers full OpenPGP interoperability and digital signatures, useful when contacts use different encryption software, but the interface can feel technical." },
        { type: "p", text: "Mailbox.org, hosted in Germany, combines secure email with office tools for small teams; it focuses on paid plans with limited entry-level storage." },
        { type: "table", head: TABLE_HEAD_EN, rows: TABLE_ROWS_EN },
        { type: "p", text: "Plans and limits change often: always confirm current details on each provider's website." },
      ],
    },
    {
      id: "methodology",
      title: "Our ranking prioritizes verifiable cryptographic modules",
      blocks: [
        { type: "p", text: "Choose a provider that uses AES-256-GCM for symmetric encryption and RSA-OAEP 2048 for key exchange: authenticated standards resistant to the padding-oracle attacks that affect older implementations." },
        { type: "p", text: "Zero-knowledge architecture is the non-negotiable baseline: the provider holds no master keys and cannot decrypt data, not even after a subpoena or a server breach. That also means it cannot reset your password, so key management becomes your responsibility." },
        { type: "p", text: "Native desktop apps for Windows, macOS and Linux offer better memory protection and integration with local security hardware than browser-only clients. MailCripty provides desktop apps for all three systems." },
      ],
    },
    {
      id: "storage",
      title: "Storage limits separate personal from professional use",
      blocks: [
        { type: "p", text: "Free tiers often impose ceilings that clash with professional work: Proton starts at 500 MB (expandable to 1 GB), Tuta offers 1 GB, Mailfence splits 500 MB for email and 500 MB for documents. A year of tax data or PDF invoices fills these limits quickly." },
        { type: "p", text: "Entry-level paid plans help but still need monitoring: Mailbox.org Light, for example, includes 2 GB. For long-term archives, choose plans with ample headroom so you never delete financial records or bounce incoming mail." },
        { type: "p", text: "MailCripty offers a 30-day free trial with 10 GB, then Top unless cancelled; Top (15 GB) is for personal daily use and Pro (40 GB) is for professionals and businesses." },
      ],
    },
    {
      id: "cost",
      title: "The true cost of privacy beyond the free tier",
      blocks: [
        { type: "p", text: "Evaluate the long-term commitment: StartMail, for example, costs $4.99 per month billed annually with up to 30 GB, and offers a 7-day trial to test compatibility before committing." },
        { type: "p", text: "Aliases protect your main identity from breaches and trackers: Atomic Mail offers ten free aliases. Calculate how many you need to avoid hidden costs as they grow." },
        { type: "p", text: "Before migrating, check refund policies and data export tools: you must be able to leave the service without losing your history. MailCripty explains data handling in its privacy policy." },
      ],
    },
    {
      id: "master-password",
      title: "Master Password management is the single point of failure",
      blocks: [
        { type: "p", text: "In a zero-knowledge service the provider never sees your password in plain text and does not store the private keys: the Master Password is the only trigger for decryption. Create a high-entropy password and keep it in a password manager or a physical safe." },
        { type: "p", text: "Leading providers turn the Master Password into a key with a deliberately slow function, so every brute-force guess is expensive. MailCripty uses Argon2id with 64 MiB of memory and 3 passes, which also makes guessing on graphics cards costly." },
        { type: "p", text: "Total privacy means total responsibility: no traditional \"forgot password\" recovery exists. If you lose your Master Password without a recovery kit, the data cannot be recovered. MailCripty lets you generate a personal Recovery Kit to store offline." },
      ],
    },
    {
      id: "enterprise",
      title: "Enterprise requirements demand more than encryption",
      blocks: [
        { type: "p", text: "Organizations with over 100 users must evaluate GDPR compliance, data processing agreements and technical documentation of the cryptographic architecture, ideally verified independently, so that zero-access is enforced by code and not only stated in a policy." },
        { type: "p", text: "Large deployments need onboarding, dedicated support and administration of users and domains. The MailCripty Enterprise plan includes company domains and member management; confirm features and minimum seats on the plans page." },
        { type: "p", text: "For hundreds of employees, professional billing matters: platforms like Paddle simplify taxes and international invoicing, and enterprise plans typically include uptime guarantees (SLAs)." },
      ],
    },
  ],
  faq: [
    { q: "What email providers are encrypted?", a: "MailCripty, Proton, Tuta, Mailfence, StartMail and Mailbox.org offer end-to-end encryption. With zero-knowledge services such as MailCripty, only sender and recipient hold the keys and the provider cannot read the content." },
    { q: "Can a recipient see encrypted email in Outlook?", a: "Only if they hold the decryption key or use a compatible standard such as S/MIME or PGP. Otherwise they receive a secure link to a web page where the message is decrypted." },
    { q: "What is better than ProtonMail?", a: "It depends on your needs. MailCripty is a strong alternative for professionals who want zero-knowledge encryption by default, desktop apps, company domains and storage up to 50 GB, made in the EU." },
  ],
  checklist: {
    title: "Checklist: selecting your final privacy protocol",
    items: [
      "Audit storage requirements: calculate the data to migrate so the plan stays cost-effective over time.",
      "Verify cryptographic transparency: the provider should document its zero-knowledge module publicly.",
      "Assess recovery protocols: make sure you can safely manage a Master Password and a recovery kit.",
      "Review administrative controls: multi-user management and permissions for teams and companies.",
      "Compare lifetime costs: look beyond the free tier at how prices scale with your volume.",
    ],
  },
};

export const PROVIDER_POST_IT: BlogPost = {
  slug: "scegliere-il-miglior-provider-email-cifrata-2026",
  lang: "it",
  alternate: "choosing-the-best-encrypted-email-provider-in-2026",
  author: "Luke Algers",
  title: "Come scegliere il miglior provider di email cifrata nel 2026",
  description:
    "Come scegliere un servizio di email cifrata nel 2026: architettura zero-knowledge, AES-256-GCM e RSA-OAEP, limiti di spazio, costi reali, recupero della Master Password e requisiti aziendali.",
  date: "2026-11-05",
  dateLabel: "5 novembre 2026",
  readMinutes: 12,
  takeaways: [
    "Scegli un'architettura zero-knowledge: solo tu possiedi le chiavi dei tuoi documenti riservati.",
    "Verifica standard crittografici come AES-256-GCM e RSA-OAEP 2048 per la conformità aziendale.",
    "Preferisci fornitori con app desktop dedicate, per ridurre i rischi della crittografia solo nel browser.",
    "Valuta spazio e alias disponibili prima di affidarti a un piano gratuito per lavoro.",
  ],
  sections: [
    {
      id: "mailcripty",
      title: "MailCripty: sicurezza zero-knowledge verificabile",
      blocks: [
        { type: "p", text: "TLS protegge i messaggi durante il viaggio, ma lascia al fornitore la possibilità di leggere e indicizzare la casella sui suoi server. Un vero servizio di email cifrata usa la cifratura end-to-end: il contenuto è leggibile solo da mittente e destinatario, e il fornitore non ha i mezzi tecnici per decifrarlo, nemmeno se obbligato per legge." },
        { type: "p", text: "MailCripty applica la cifratura end-to-end di default, senza impostazioni da configurare. Il modulo crittografico cifra email e allegati sul tuo dispositivo prima che arrivino al server: contratti, fatture e dati di fatturazione non possono essere letti né profilati dal fornitore." },
        { type: "p", text: "Il funzionamento della cifratura è documentato pubblicamente nella pagina del codice di MailCripty, così i team tecnici possono verificarlo invece di fidarsi delle promesse. Prima di scegliere un piano valuta spazio e numero di utenti necessari e controlla i prezzi aggiornati nella pagina Piani." },
      ],
    },
    {
      id: "alternative",
      title: "Le alternative sicure da considerare nel 2026",
      blocks: [
        { type: "p", text: "Proton offre l'ecosistema più maturo di strumenti per la privacy, con calendario e cloud cifrati. Spazio maggiore e funzioni più utili sono riservati ai piani a pagamento." },
        { type: "p", text: "Tuta cifra quanti più metadati possibile, oggetto compreso, con un'interfaccia essenziale. Non supporta IMAP/SMTP standard, quindi non è adatto a chi usa Outlook o Apple Mail." },
        { type: "p", text: "Mailfence offre piena compatibilità OpenPGP e firme digitali, utile se i tuoi contatti usano software di cifratura diversi, ma l'interfaccia può risultare tecnica." },
        { type: "p", text: "Mailbox.org, ospitato in Germania, unisce posta sicura e strumenti d'ufficio per piccoli team; punta sui piani a pagamento con poco spazio nei livelli base." },
        {
          type: "table",
          head: ["Fornitore", "Tipo di cifratura", "Spazio gratuito", "Ideale per"],
          rows: [
            ["Proton", "PGP end-to-end", "Verifica sul sito del fornitore", "Uso professionale generale"],
            ["Tuta", "AES/RSA end-to-end", "Verifica sul sito del fornitore", "Privacy dei metadati"],
            ["Mailfence", "OpenPGP", "Verifica sul sito del fornitore", "Interoperabilità"],
            ["StartMail", "PGP / alias", "Solo abbonamento", "Protezione dell'identità"],
            ["Mailbox.org", "PGP / ufficio sicuro", "Solo a pagamento", "Produttività dei team"],
          ],
        },
        { type: "p", text: "Piani e limiti cambiano spesso: controlla sempre i dettagli aggiornati sul sito di ogni fornitore." },
      ],
    },
    {
      id: "metodo",
      title: "Il nostro criterio premia i moduli crittografici verificabili",
      blocks: [
        { type: "p", text: "Scegli un fornitore che usa AES-256-GCM per la cifratura simmetrica e RSA-OAEP 2048 per lo scambio delle chiavi: standard autenticati e resistenti agli attacchi di tipo padding oracle che colpiscono le implementazioni più vecchie." },
        { type: "p", text: "L'architettura zero-knowledge è il requisito minimo: il fornitore non possiede chiavi master e non può decifrare i dati, nemmeno dopo un ordine del giudice o una violazione del server. Per lo stesso motivo non può reimpostare la tua password: la gestione delle chiavi diventa tua responsabilità." },
        { type: "p", text: "Le app desktop native per Windows, macOS e Linux offrono una migliore protezione della memoria rispetto ai client solo web. MailCripty ha app desktop per tutti e tre i sistemi." },
      ],
    },
    {
      id: "spazio",
      title: "Lo spazio separa l'uso personale da quello professionale",
      blocks: [
        { type: "p", text: "I piani gratuiti hanno limiti stretti: Proton parte da 500 MB (espandibili a 1 GB), Tuta offre 1 GB, Mailfence divide 500 MB per la posta e 500 MB per i documenti. Un anno di documenti fiscali o fatture PDF li esaurisce in fretta." },
        { type: "p", text: "I piani base a pagamento aiutano ma vanno tenuti d'occhio: Mailbox.org Light, per esempio, include 2 GB. Per archivi a lungo termine scegli piani con ampio margine, così non dovrai cancellare documenti contabili né perdere email per casella piena." },
        { type: "p", text: "MailCripty offre una prova gratuita di 30 giorni con 10 GB, poi Top salvo disdetta; Top (15 GB) è pensato per l’uso personale quotidiano e Pro (40 GB) per professionisti e aziende." },
      ],
    },
    {
      id: "costi",
      title: "Il costo reale della privacy oltre il piano gratuito",
      blocks: [
        { type: "p", text: "Valuta l'impegno nel lungo periodo: StartMail, per esempio, costa 4,99 $ al mese con fatturazione annuale e fino a 30 GB, con 7 giorni di prova per verificare la compatibilità prima di abbonarsi." },
        { type: "p", text: "Gli alias proteggono la tua identità principale da violazioni e tracciamenti: Atomic Mail ne offre dieci gratuiti. Calcola quanti te ne servono per evitare costi nascosti." },
        { type: "p", text: "Prima di migrare controlla rimborsi e strumenti di esportazione: devi poter lasciare il servizio senza perdere lo storico. MailCripty descrive il trattamento dei dati nell'informativa privacy." },
      ],
    },
    {
      id: "master-password",
      title: "La Master Password è il punto critico",
      blocks: [
        { type: "p", text: "In un servizio zero-knowledge il fornitore non vede mai la password in chiaro e non conserva le chiavi private: la Master Password è l'unico modo per decifrare la casella. Creane una robusta e conservala in un gestore di password o in una cassaforte fisica." },
        { type: "p", text: "I fornitori migliori trasformano la Master Password in una chiave con una funzione volutamente lenta, così ogni tentativo di forza bruta costa caro. MailCripty usa Argon2id con 64 MiB di memoria e 3 passate, che rende costosi anche i tentativi con schede grafiche." },
        { type: "p", text: "Privacy totale significa responsabilità totale: non esiste il classico «password dimenticata». Se perdi la Master Password senza un kit di recupero, i dati non sono recuperabili. MailCripty ti fa generare un Recovery Kit personale da conservare offline." },
      ],
    },
    {
      id: "aziende",
      title: "Le aziende hanno bisogno di più della sola cifratura",
      blocks: [
        { type: "p", text: "Oltre i 100 utenti contano conformità GDPR, accordi sul trattamento dei dati e documentazione tecnica dell'architettura crittografica, possibilmente verificata da terzi, perché l'accesso zero sia garantito dal codice e non solo scritto in un'informativa." },
        { type: "p", text: "Le installazioni grandi richiedono avvio guidato, assistenza dedicata e gestione di utenti e domini. Il piano Enterprise di MailCripty include domini aziendali e gestione dei membri; verifica funzioni e numero minimo di utenti nella pagina Piani." },
        { type: "p", text: "Con centinaia di dipendenti serve una fatturazione professionale: piattaforme come Paddle semplificano tasse e fatture internazionali, e i piani aziendali includono di solito garanzie di disponibilità (SLA)." },
      ],
    },
  ],
  faq: [
    { q: "Quali provider di email sono cifrati?", a: "MailCripty, Proton, Tuta, Mailfence, StartMail e Mailbox.org offrono cifratura end-to-end. Nei servizi zero-knowledge come MailCripty solo mittente e destinatario possiedono le chiavi e il fornitore non può leggere il contenuto." },
    { q: "Un destinatario può leggere un'email cifrata in Outlook?", a: "Solo se possiede la chiave o usa uno standard compatibile come S/MIME o PGP. Altrimenti riceve un link sicuro a una pagina web dove il messaggio viene decifrato." },
    { q: "Cosa c'è di meglio di ProtonMail?", a: "Dipende dalle esigenze. MailCripty è un'alternativa solida per i professionisti che vogliono cifratura zero-knowledge di default, app desktop, domini aziendali e fino a 50 GB di spazio, Made in UE." },
  ],
  checklist: {
    title: "Checklist: la scelta finale del tuo protocollo di riservatezza",
    items: [
      "Calcola lo spazio: stima i dati da migrare perché il piano resti conveniente nel tempo.",
      "Verifica la trasparenza crittografica: il fornitore deve documentare pubblicamente il modulo zero-knowledge.",
      "Valuta il recupero: assicurati di saper gestire in sicurezza Master Password e kit di recupero.",
      "Controlla la gestione: più utenti e permessi per team e aziende.",
      "Confronta i costi nel tempo: guarda oltre il piano gratuito e come crescono i prezzi.",
    ],
  },
};
