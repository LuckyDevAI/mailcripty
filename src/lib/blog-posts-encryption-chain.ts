import type { BlogPost } from "./blog-posts";

const SLUG_IT = "catena-crittografia-email-oggetto-cifrato-argon2id-aes-gcm";
const SLUG_EN = "email-encryption-chain-encrypted-subject-argon2id-aes-gcm";

export const ENCRYPTION_CHAIN_POST_IT: BlogPost = {
  slug: SLUG_IT,
  lang: "it",
  alternate: SLUG_EN,
  author: "Luke Algers",
  title: "La catena crittografica di MailCripty: perché e come cifriamo anche l'oggetto dell'email",
  description: "Dalla Master Password alla chiave privata, da AES-256-GCM a RSA-OAEP: come MailCripty protegge oggetto e contenuto, e dove finisce la cifratura end-to-end.",
  date: "2027-01-16T00:10:00Z",
  dateLabel: "16 gennaio 2027",
  readMinutes: 8,
  takeaways: [
    "Nei messaggi interni cifrati l'oggetto e il corpo vengono uniti nello stesso contenuto e cifrati sul dispositivo prima dell'invio.",
    "AES-256-GCM protegge il contenuto; RSA-OAEP a 2048 bit protegge la chiave AES destinata al destinatario.",
    "La Master Password apre la cassetta tramite Argon2id: non è la password di accesso e non viene inviata al server.",
    "Per un destinatario esterno la cassetta sicura usa un link e un codice OTP separato; oggetto e corpo restano cifrati.",
    "La posta SMTP ordinaria verso o da altri fornitori non è E2EE: l'oggetto e alcuni metadati possono restare leggibili.",
  ],
  sections: [
    {
      id: "oggetto",
      title: "Perché anche l'oggetto dell'email merita protezione?",
      blocks: [
        { type: "p", text: "L'oggetto sembra una piccola informazione, ma spesso racconta già il contenuto: «contratto firmato», «referto», «offerta riservata» o «cambio IBAN» possono rivelare rapporti, intenzioni e attività riservate. Proteggere soltanto il corpo lascerebbe quindi esposta una parte sensibile del messaggio." },
        { type: "p", text: "In MailCripty la risposta dipende dal percorso. Nei messaggi interni cifrati l'oggetto non viene salvato come testo leggibile separato: entra nello stesso contenuto cifrato del corpo. Nella posta SMTP ordinaria, invece, l'oggetto è un'intestazione del messaggio e non può essere protetto come una comunicazione E2EE tra utenti MailCripty." },
        {
          type: "table",
          head: ["Percorso", "Oggetto", "Corpo", "Che cosa resta visibile"],
          rows: [
            ["Messaggio interno cifrato", "Cifrato insieme al contenuto", "Cifrato sul dispositivo", "Metadati tecnici necessari alla consegna"],
            ["Cassetta sicura per esterni", "Cifrato con una chiave derivata dall'OTP", "Cifrato separatamente con la stessa chiave", "Link, scadenza e dati tecnici necessari"],
            ["Email SMTP ordinaria", "Intestazione leggibile", "Non E2EE", "Intestazioni e contenuto secondo il percorso del messaggio"],
          ],
        },
      ],
    },
    {
      id: "interni",
      title: "Come funziona la catena nei messaggi interni cifrati?",
      blocks: [
        { type: "p", text: "Quando scrivi a un altro utente MailCripty, il browser prepara un pacchetto che contiene oggetto e corpo. La cifratura avviene prima che il pacchetto lasci il dispositivo: il server riceve una busta cifrata, non un oggetto e un testo da leggere." },
        {
          type: "ul",
          items: [
            "Il browser genera una chiave AES casuale per il messaggio.",
            "AES-256-GCM cifra il pacchetto con un vettore iniziale casuale di 12 byte e verifica anche l'integrità dei dati.",
            "La chiave AES viene chiusa con la chiave pubblica RSA-OAEP a 2048 bit del destinatario, usando SHA-256.",
            "L'impronta della chiave del destinatario viene legata ai dati autenticati della busta: spostarla su un'altra chiave non la rende apribile.",
            "Il destinatario usa la propria chiave privata per recuperare la chiave AES e decifrare oggetto e corpo sul proprio dispositivo.",
          ],
        },
        { type: "p", text: "AES e RSA hanno quindi due compiti diversi. AES è efficiente per cifrare il contenuto; RSA-OAEP serve a consegnare la chiave simmetrica al destinatario senza rendere pubblica la chiave privata. Non sono alternative: lavorano in sequenza." },
        { type: "p", text: "Questa protezione riguarda il contenuto coperto dalla busta. Indirizzi, orari, dimensioni e altri dati necessari al funzionamento della posta non diventano automaticamente segreti: vanno valutati come metadati separati." },
      ],
    },
    {
      id: "chiavi",
      title: "Come si passa dalla Master Password alla chiave privata?",
      blocks: [
        { type: "p", text: "La Master Password non è la password con cui entri nell'account. La password di accesso protegge l'ingresso; la Master Password protegge il materiale crittografico che apre la cassetta. Biometria e passkey possono semplificare l'accesso all'app, ma non sostituiscono la Master Password." },
        { type: "p", text: "MailCripty deriva la protezione della chiave con Argon2id usando 64 MiB di memoria, 3 passate e parallelismo 1. Il calcolo avviene sul dispositivo, in un Web Worker quando disponibile. Argon2id rende costosi i tentativi di indovinare la password perché richiede tempo e memoria per ogni prova." },
        {
          type: "ul",
          items: [
            "La Master Password non viene inviata al server per essere verificata.",
            "Dopo lo sblocco, la chiave privata usata dal browser è impostata come non esportabile: può decifrare, ma non può essere copiata come file.",
            "Il Recovery Kit va generato e conservato offline: senza Master Password e senza un recupero utilizzabile, i contenuti cifrati possono diventare irrecuperabili.",
          ],
        },
        { type: "p", text: "Una chiave non esportabile riduce il rischio di furto della chiave, ma non rende sicuro un dispositivo compromesso. Se il computer o il telefono è infetto, il malware può osservare ciò che leggi o scrivi mentre la cassetta è aperta." },
      ],
    },
    {
      id: "esterni",
      title: "Che cosa cambia per un destinatario che non usa MailCripty?",
      blocks: [
        { type: "p", text: "Per un destinatario esterno non esiste automaticamente una chiave pubblica MailCripty con cui costruire la busta interna. L'invio cifrato usa quindi una cassetta sicura: il messaggio viene protetto con un link e un codice di accesso OTP da comunicare separatamente." },
        {
          type: "ul",
          items: [
            "Il browser genera un token per il link, un codice OTP di 8 caratteri e un salt casuale.",
            "Dal codice OTP e dal salt viene derivata una chiave con PBKDF2-HMAC-SHA-256 da 250.000 iterazioni.",
            "Oggetto e corpo vengono cifrati con AES-256-GCM usando quella chiave; il server conserva i dati cifrati e le impronte necessarie alla verifica.",
            "L'email di notifica contiene il link e la scadenza, non l'oggetto del messaggio protetto.",
          ],
        },
        { type: "p", text: "Il codice va comunicato su un canale diverso dall'email che porta il link. Chi possiede soltanto il link non dovrebbe poter aprire il contenuto; chi possiede soltanto il codice non ha il percorso completo per raggiungerlo. La cassetta sicura ha una scadenza e non equivale a una conversazione E2EE tra due account MailCripty." },
      ],
    },
    {
      id: "confini",
      title: "Dove finisce la cifratura end-to-end?",
      blocks: [
        { type: "p", text: "Una normale email SMTP verso un altro fornitore non diventa end-to-end cifrata perché MailCripty la tratta con attenzione. Nell'invio esterno ordinario l'oggetto e il corpo vengono consegnati come email tradizionale; per questo l'app chiede una conferma esplicita prima dell'invio non cifrato." },
        { type: "p", text: "Lo stesso vale per un messaggio esterno ricevuto senza E2EE. Eventuali protezioni applicate durante la conservazione possono ridurre l'esposizione successiva, ma non cancellano il percorso già compiuto dal messaggio né trasformano retroattivamente il protocollo SMTP in una cifratura end-to-end." },
        {
          type: "table",
          head: ["Protezione", "Che cosa fa", "Che cosa non promette"],
          rows: [
            ["TLS", "Protegge una connessione tra due punti", "Non rende il fornitore incapace di leggere il contenuto"],
            ["Cifratura a riposo", "Protegge i dati archiviati", "Non equivale a E2EE se il fornitore possiede le chiavi"],
            ["E2EE interna", "Mantiene il contenuto leggibile solo con le chiavi degli utenti", "Non nasconde automaticamente metadati e dispositivi compromessi"],
          ],
        },
        { type: "p", text: "Dire «cifriamo anche l'oggetto» è quindi corretto solo specificando il percorso: nei messaggi interni cifrati e nella cassetta sicura, sì; nella posta SMTP ordinaria, no. La distinzione è parte della sicurezza, non una nota a piè di pagina." },
      ],
    },
    {
      id: "verifica",
      title: "Come valutare una catena crittografica senza fermarsi agli slogan?",
      blocks: [
        { type: "p", text: "Chiedi sempre dove avviene ogni passaggio e quale dato resta disponibile al fornitore. Un elenco di algoritmi non basta: contano la generazione delle chiavi, la loro conservazione, la protezione della Master Password, il destinatario e il tipo di consegna." },
        {
          type: "articles",
          items: [
            { slug: "architettura-sicurezza-mailcripty-argon2id-chiavi-non-esportabili-e2ee", text: "Architettura di sicurezza MailCripty: parametri e limiti dell'E2EE" },
            { slug: "privacy-crittografia-germania-svizzera-confronto-giurisdizione", text: "Privacy e crittografia: Germania e Svizzera a confronto" },
          ],
        },
      ],
    },
  ],
  faq: [
    { q: "MailCripty cifra davvero anche l'oggetto?", a: "Sì, nei messaggi interni cifrati l'oggetto viene incluso nel contenuto cifrato insieme al corpo. Anche nella cassetta sicura per esterni l'oggetto viene cifrato con una chiave derivata dall'OTP. Nell'email SMTP ordinaria, invece, l'oggetto resta un'intestazione non E2EE." },
    { q: "Perché MailCripty usa AES e RSA insieme?", a: "AES-256-GCM cifra efficientemente il contenuto e ne verifica l'integrità; RSA-OAEP protegge la chiave AES per il destinatario. Il primo protegge il messaggio, il secondo la consegna della chiave." },
    { q: "Il server può leggere oggetto e corpo di un messaggio interno?", a: "Non quando il messaggio usa la busta E2EE prevista: il server riceve i dati cifrati e non possiede la chiave privata del destinatario. Restano da valutare separatamente metadati, posta esterna ordinaria e sicurezza dei dispositivi." },
    { q: "Che differenza c'è tra Master Password e codice OTP?", a: "La Master Password protegge la cassetta e le chiavi dell'account. L'OTP è un codice separato per aprire una cassetta sicura condivisa con un destinatario esterno; non sostituisce la Master Password." },
    { q: "Se perdo la Master Password posso recuperare le email cifrate?", a: "Non tramite una richiesta al supporto: il servizio non può recuperarla. Puoi riaprire la cassetta con il Recovery Kit conservato offline; senza Master Password e senza recupero utilizzabile, i contenuti cifrati possono restare inaccessibili." },
  ],
  checklist: {
    title: "Checklist: la catena di cifratura in sei controlli",
    items: [
      "Verifica se oggetto e corpo sono cifrati insieme o soltanto il corpo.",
      "Controlla dove nasce la chiave AES e chi possiede la chiave privata RSA.",
      "Chiedi parametri e luogo di calcolo della derivazione della Master Password.",
      "Distingui la cassetta sicura con OTP dalla posta SMTP ordinaria.",
      "Esamina quali metadati restano leggibili e per quanto tempo.",
      "Conserva il Recovery Kit offline e proteggi i dispositivi usati per leggere la posta.",
    ],
  },
};

export const ENCRYPTION_CHAIN_POST_EN: BlogPost = {
  slug: SLUG_EN,
  lang: "en",
  alternate: SLUG_IT,
  author: "Luke Algers",
  title: "MailCripty's encryption chain: why and how we encrypt the Email subject too",
  description: "From Master Password to private key, from AES-256-GCM to RSA-OAEP: how MailCripty protects subject and content, and where end-to-end encryption ends.",
  date: "2027-01-16T00:10:00Z",
  dateLabel: "January 16, 2027",
  readMinutes: 8,
  takeaways: [
    "In encrypted internal messages, the subject and body are combined into one payload and encrypted on the device before sending.",
    "AES-256-GCM protects the content; 2048-bit RSA-OAEP protects the AES key intended for the recipient.",
    "The Master Password unlocks the vault through Argon2id: it is not the sign-in password and is not sent to the server.",
    "For an outside recipient, the secure vault uses a link and a separate OTP code; subject and body remain encrypted.",
    "Ordinary SMTP mail to or from other providers is not E2EE: the subject and some metadata may remain readable.",
  ],
  sections: [
    {
      id: "subject",
      title: "Why does the Email subject deserve protection too?",
      blocks: [
        { type: "p", text: "The subject looks like a small detail, but it often reveals the content already: «signed contract», «medical report», «confidential offer» or «bank details change» can expose relationships, intentions and private activities. Protecting only the body would leave a sensitive part of the message exposed." },
        { type: "p", text: "In MailCripty the answer depends on the delivery path. In encrypted internal messages the subject is not stored as separate readable text: it enters the same encrypted payload as the body. In ordinary SMTP mail, however, the subject is a message header and cannot be protected like an E2EE communication between MailCripty users." },
        {
          type: "table",
          head: ["Path", "Subject", "Body", "What remains visible"],
          rows: [
            ["Encrypted internal message", "Encrypted with the content", "Encrypted on the device", "Technical metadata needed for delivery"],
            ["Secure vault for outside recipients", "Encrypted with a key derived from the OTP", "Encrypted separately with the same key", "Link, expiry and necessary technical data"],
            ["Ordinary SMTP Email", "Readable header", "Not E2EE", "Headers and content according to the message path"],
          ],
        },
      ],
    },
    {
      id: "internal",
      title: "How does the chain work for encrypted internal messages?",
      blocks: [
        { type: "p", text: "When you write to another MailCripty user, the browser prepares a payload containing subject and body. Encryption happens before that payload leaves the device: the server receives an encrypted envelope, not a subject and body it can read." },
        {
          type: "ul",
          items: [
            "The browser generates a random AES key for the message.",
            "AES-256-GCM encrypts the payload with a random 12-byte initialisation vector and also verifies data integrity.",
            "The AES key is sealed with the recipient's 2048-bit RSA-OAEP public key, using SHA-256.",
            "The recipient key fingerprint is bound to the envelope's authenticated data: moving it to another key does not make it open.",
            "The recipient uses their private key to recover the AES key and decrypt subject and body on their device.",
          ],
        },
        { type: "p", text: "AES and RSA therefore have different jobs. AES is efficient for encrypting content; RSA-OAEP delivers the symmetric key to the recipient without exposing the private key. They are not alternatives: they work in sequence." },
        { type: "p", text: "This protection covers the content inside the envelope. Addresses, timestamps, sizes and other data needed to operate the mail service do not automatically become secret: they must be assessed as separate metadata." },
      ],
    },
    {
      id: "keys",
      title: "How do you get from the Master Password to the private key?",
      blocks: [
        { type: "p", text: "The Master Password is not the password you use to sign in. The sign-in password protects account access; the Master Password protects the cryptographic material that opens the vault. Biometrics and passkeys can make app access easier, but they do not replace the Master Password." },
        { type: "p", text: "MailCripty derives the key protection with Argon2id using 64 MiB of memory, 3 passes and parallelism 1. The calculation happens on the device, in a Web Worker when available. Argon2id makes password guessing expensive because each attempt requires time and memory." },
        {
          type: "ul",
          items: [
            "The Master Password is not sent to the server for verification.",
            "After unlocking, the private key used by the browser is configured as non-exportable: it can decrypt, but cannot be copied as a file.",
            "The Recovery Kit must be generated and kept offline: without the Master Password and a usable recovery method, encrypted content may become unrecoverable.",
          ],
        },
        { type: "p", text: "A non-exportable key reduces the risk of key theft, but it does not make a compromised device safe. If the computer or phone is infected, malware can observe what you read or type while the vault is open." },
      ],
    },
    {
      id: "external",
      title: "What changes for a recipient who does not use MailCripty?",
      blocks: [
        { type: "p", text: "For an outside recipient there is not automatically a MailCripty public key with which to build the internal envelope. Encrypted sending therefore uses a secure vault: the message is protected with a link and an OTP access code to be shared separately." },
        {
          type: "ul",
          items: [
            "The browser generates a link token, an 8-character OTP code and a random salt.",
            "A key is derived from the OTP and salt using PBKDF2-HMAC-SHA-256 with 250,000 iterations.",
            "Subject and body are encrypted with AES-256-GCM using that key; the server stores encrypted data and the fingerprints needed for verification.",
            "The notification Email contains the link and expiry, not the protected message subject.",
          ],
        },
        { type: "p", text: "The code should be shared through a channel different from the Email carrying the link. Someone with only the link should not be able to open the content; someone with only the code does not have the complete path to it. The secure vault expires and is not the same as an E2EE conversation between two MailCripty accounts." },
      ],
    },
    {
      id: "limits",
      title: "Where does end-to-end encryption end?",
      blocks: [
        { type: "p", text: "An ordinary SMTP Email to another provider does not become end-to-end encrypted because MailCripty handles it carefully. In ordinary external sending, subject and body are delivered as a traditional Email; this is why the app asks for explicit confirmation before unencrypted sending." },
        { type: "p", text: "The same applies to an external message received without E2EE. Protections applied during storage can reduce subsequent exposure, but they do not erase the journey the message has already taken or retroactively turn SMTP into end-to-end encryption." },
        {
          type: "table",
          head: ["Protection", "What it does", "What it does not promise"],
          rows: [
            ["TLS", "Protects a connection between two points", "It does not make the provider unable to read content"],
            ["Encryption at rest", "Protects stored data", "It is not E2EE if the provider holds the keys"],
            ["Internal E2EE", "Keeps content readable only with users' keys", "It does not automatically hide metadata or compromised devices"],
          ],
        },
        { type: "p", text: "Saying «we encrypt the subject too» is therefore accurate only when the path is specified: in encrypted internal messages and the secure vault, yes; in ordinary SMTP mail, no. This distinction is part of security, not a footnote." },
      ],
    },
    {
      id: "verify",
      title: "How should you assess an encryption chain beyond slogans?",
      blocks: [
        { type: "p", text: "Always ask where each step happens and which data remains available to the provider. A list of algorithms is not enough: key generation, storage, Master Password protection, the recipient and the delivery type all matter." },
        {
          type: "articles",
          items: [
            { slug: "mailcripty-security-architecture-argon2id-non-exportable-keys-e2ee", text: "MailCripty security architecture: parameters and E2EE limits" },
            { slug: "privacy-encryption-germany-switzerland-jurisdiction-comparison", text: "Privacy and encryption: Germany and Switzerland compared" },
          ],
        },
      ],
    },
  ],
  faq: [
    { q: "Does MailCripty really encrypt the subject too?", a: "Yes. In encrypted internal messages the subject is included in the encrypted payload together with the body. In the secure vault for outside recipients, the subject is also encrypted with a key derived from the OTP. In ordinary SMTP Email, however, the subject remains a non-E2EE header." },
    { q: "Why does MailCripty use AES and RSA together?", a: "AES-256-GCM efficiently encrypts content and verifies its integrity; RSA-OAEP protects the AES key for the recipient. The first protects the message, the second protects delivery of the key." },
    { q: "Can the server read the subject and body of an internal message?", a: "Not when the message uses the intended E2EE envelope: the server receives encrypted data and does not hold the recipient's private key. Metadata, ordinary external mail and device security must still be assessed separately." },
    { q: "What is the difference between the Master Password and the OTP?", a: "The Master Password protects the vault and the account keys. The OTP is a separate code for opening a secure vault shared with an outside recipient; it does not replace the Master Password." },
    { q: "If I lose my Master Password, can I recover encrypted Emails?", a: "Not by asking support: the service cannot recover it. You can reopen the vault with the Recovery Kit kept offline; without the Master Password and a usable recovery method, encrypted content may remain inaccessible." },
  ],
  checklist: {
    title: "Checklist: six checks for an encryption chain",
    items: [
      "Check whether subject and body are encrypted together or only the body is protected.",
      "Check where the AES key is created and who holds the RSA private key.",
      "Ask for the parameters and location of Master Password key derivation.",
      "Distinguish the OTP secure vault from ordinary SMTP mail.",
      "Review which metadata remains readable and for how long.",
      "Keep the Recovery Kit offline and protect the devices used to read mail.",
    ],
  },
};
