import type { BlogPost } from "./blog-posts";

const EN = "post-quantum-email-protection-rsa-ml-kem-768";
const IT = "protezione-post-quantum-email-rsa-ml-kem-768";

export const POST_QUANTUM_EN: BlogPost = {
  slug: EN,
  lang: "en",
  alternate: IT,
  author: "Luke Algers",
  title: "Post-quantum email protection: how MailCripty combines RSA and ML-KEM-768",
  description:
    "What post-quantum cryptography means for email, why harvest-now-decrypt-later attacks matter, and how MailCripty's hybrid RSA-OAEP and ML-KEM-768 design protects new messages, attachments and chats.",
  date: "2027-01-24T00:10:00Z",
  dateLabel: "24 January 2027",
  readMinutes: 8,
  takeaways: [
    "Post-quantum cryptography addresses the risk that future quantum computers could break widely used public-key algorithms such as RSA.",
    "MailCripty combines RSA-OAEP with ML-KEM-768, the key-encapsulation mechanism standardized by NIST in FIPS 203.",
    "AES-256-GCM still encrypts the content; the hybrid layer protects the key that unlocks it.",
    "Opening a hybrid envelope requires both the RSA secret and the ML-KEM secret, combined through HKDF-SHA-256.",
    "Hybrid protection applies to new encrypted content when the recipient has a compatible key; older messages and ordinary SMTP email keep their existing properties.",
  ],
  sections: [
    {
      id: "why-post-quantum",
      title: "Why should email be protected against future quantum computers?",
      blocks: [
        {
          type: "p",
          text: "Email often has a very long life. A contract, a medical document, a confidential business proposal or a personal conversation can remain sensitive for years after it is sent. Protecting it only against today's computers is therefore not enough: the useful life of the secret may be longer than the life of the cryptographic assumption protecting it.",
        },
        {
          type: "p",
          text: "The best-known reason is the so-called harvest now, decrypt later strategy. An attacker could collect encrypted communications today and store them, hoping that future quantum computers will make it possible to recover the keys. The attacker does not need to read the message immediately for the damage to matter later.",
        },
        {
          type: "p",
          text: "Quantum computers capable of breaking real-world RSA keys are not an everyday tool today. Post-quantum design is nevertheless a precaution worth taking before that capability exists, because replacing cryptography after years of messages have been archived cannot retroactively protect everything that was already captured.",
        },
      ],
    },
    {
      id: "what-is-ml-kem",
      title: "What is ML-KEM-768, and what does it not do?",
      blocks: [
        {
          type: "p",
          text: "ML-KEM-768 is a post-quantum key-encapsulation mechanism standardized by NIST in FIPS 203. Its job is to let two parties establish a shared secret using the recipient's public key, without transmitting that secret in readable form. It is based on mathematical problems for which no efficient general quantum attack comparable to Shor's algorithm against RSA is known.",
        },
        {
          type: "p",
          text: "ML-KEM does not replace the encryption of the email itself, and it is not a quantum computer or a service that requires quantum hardware. It is ordinary software that runs on the devices people already use. Its purpose is to add a key-establishment mechanism designed for a future in which quantum attacks are part of the threat model.",
        },
        {
          type: "table",
          head: ["Layer", "Role in MailCripty", "What it protects"],
          rows: [
            ["AES-256-GCM", "Encrypts and authenticates the content", "Message text, attachments and chat content"],
            ["RSA-OAEP", "Delivers one independent secret", "Classical public-key protection of the content key"],
            ["ML-KEM-768", "Delivers another independent secret", "Post-quantum protection of the content key"],
            ["HKDF-SHA-256", "Combines the two secrets", "Derivation of the key that wraps the content key"],
          ],
        },
      ],
    },
    {
      id: "hybrid-envelope",
      title: "How does MailCripty's hybrid envelope work?",
      blocks: [
        {
          type: "p",
          text: "MailCripty continues to encrypt content with AES-256-GCM. Instead of relying on a single public-key mechanism to protect the AES key, the hybrid format creates two independent secrets: one is encrypted with RSA-OAEP and the other is established through ML-KEM-768 encapsulation.",
        },
        {
          type: "p",
          text: "The two secrets are combined with HKDF-SHA-256. The derivation is bound to the recipient's ML-KEM public key and to the RSA and ML-KEM ciphertexts, so the wrapping key belongs to that specific envelope. The resulting key encrypts the AES content key with AES-GCM.",
        },
        {
          type: "p",
          text: "To open a hybrid envelope, the recipient must recover the RSA secret with the RSA private key and decapsulate the ML-KEM secret with the corresponding private key. Both are needed to derive the wrapping key and unlock the content key. This is why the design does not depend on only one of the two algorithm families remaining secure.",
        },
        {
          type: "ul",
          items: [
            "The content key remains separate from the long-term account keys.",
            "The ML-KEM seed is generated independently from the RSA key.",
            "The private ML-KEM material stays with the account's protected key material and is not sent as a readable server-side secret.",
            "The hybrid envelope is identified as version 3, so readers can distinguish it from earlier formats.",
          ],
        },
      ],
    },
    {
      id: "why-hybrid",
      title: "Why combine classical and post-quantum protection instead of replacing RSA?",
      blocks: [
        {
          type: "p",
          text: "A hybrid design reduces the risk of committing the whole system to a single new assumption. RSA-OAEP has a long operational history, while ML-KEM-768 adds protection against a different class of future attacks. Requiring both secrets means that an attacker who defeats only one layer still does not obtain the content key.",
        },
        {
          type: "p",
          text: "Hybrid encryption also supports a gradual transition. Recipients whose keys include ML-KEM can receive the new envelope, while recipients with older keys can still use the previous RSA-OAEP format. Compatibility is not presented as post-quantum protection: an RSA-only message remains RSA-only.",
        },
        {
          type: "p",
          text: "This approach is sometimes called cryptographic agility: the ability to introduce stronger mechanisms without making every existing message unreadable or forcing every correspondent to change keys at the same moment.",
        },
      ],
    },
    {
      id: "coverage",
      title: "Which MailCripty content can use post-quantum hybrid protection?",
      blocks: [
        {
          type: "p",
          text: "The hybrid format is available for new encrypted messages, attachments and chats when the recipient's public key includes its ML-KEM component. The same principle can protect the different content types without turning the server into a reader of the plaintext.",
        },
        {
          type: "p",
          text: "Accounts receive the additional key material through the protected vault and recovery flow. The Recovery Kit matters because it is part of preserving access to the private keys: post-quantum encryption is not useful if the legitimate owner cannot safely recover the account.",
        },
        {
          type: "p",
          text: "Messages already stored do not automatically become hybrid. They remain readable in their original format, which avoids breaking archives and makes clear which protection each item actually has. New protection should never be described as a retroactive change to old ciphertext.",
        },
      ],
    },
    {
      id: "limits",
      title: "What are the limits of post-quantum email protection?",
      blocks: [
        {
          type: "p",
          text: "Post-quantum encryption does not make every email end-to-end encrypted. Ordinary SMTP messages exchanged with external providers still depend on the other provider and on the transport path. MailCripty's hybrid envelope protects supported internal encrypted content; it does not rewrite the security properties of the wider email system.",
        },
        {
          type: "p",
          text: "It also does not hide every metadata element, prevent malware on a device, or protect a message after an authorized person has decrypted it on a compromised computer. Addresses, timestamps and delivery information may still matter for privacy and must be considered separately.",
        },
        {
          type: "p",
          text: "Finally, no algorithm is a promise of absolute security. Implementation quality, random-number generation, key custody, account recovery and device protection all remain essential. Post-quantum cryptography is one layer of a broader security design, not a substitute for it.",
        },
      ],
    },
    {
      id: "practical-value",
      title: "Why does this matter for people and organizations today?",
      blocks: [
        {
          type: "p",
          text: "The practical value is time. A legal agreement, a medical record, a business negotiation or a personal archive may need confidentiality long after the day it was sent. Adding post-quantum protection to new content reduces the chance that today's stored ciphertext becomes tomorrow's readable archive.",
        },
        {
          type: "p",
          text: "For organizations, the important question is not simply whether a product mentions quantum computing. It is whether the design explains which algorithm protects which layer, how keys are stored, what happens to old messages and where encryption stops. Clear answers make it possible to evaluate the protection instead of accepting a label.",
        },
      ],
    },
  ],
  faq: [
    {
      q: "Does ML-KEM-768 encrypt the text of an email directly?",
      a: "No. AES-256-GCM encrypts the content. ML-KEM-768 helps establish one of the secrets used to protect the AES content key.",
    },
    {
      q: "Why does MailCripty still use RSA if it supports post-quantum cryptography?",
      a: "The hybrid design uses RSA-OAEP and ML-KEM-768 together. Opening a hybrid envelope requires both secrets, so the system does not rely on only one algorithm family.",
    },
    {
      q: "Are old MailCripty messages automatically post-quantum protected?",
      a: "No. Existing messages remain in their original format. Hybrid protection applies to new encrypted content when the recipient has a compatible key.",
    },
    {
      q: "Does post-quantum protection make external SMTP email end-to-end encrypted?",
      a: "No. Ordinary email exchanged with external providers retains the limits of SMTP and the other provider's handling. The hybrid envelope applies to supported encrypted MailCripty content.",
    },
    {
      q: "Do I need a quantum computer to use ML-KEM?",
      a: "No. ML-KEM runs in ordinary software on current devices. It is designed to resist future quantum attacks, not to require quantum hardware.",
    },
    {
      q: "What happens if a recipient does not have a hybrid key?",
      a: "MailCripty can use the previous RSA-OAEP format for compatibility. That message should not be described as having hybrid post-quantum protection.",
    },
  ],
  checklist: {
    title: "Checklist: evaluate post-quantum email protection",
    items: [
      "Check whether the service explains which layer is post-quantum and which layer encrypts the content.",
      "Distinguish hybrid protection from RSA-only compatibility messages.",
      "Ask whether old messages are converted or remain in their original format.",
      "Protect the Master Password, Recovery Kit and devices, not only the algorithms.",
      "Remember that external SMTP email and metadata need separate consideration.",
    ],
  },
};

export const POST_QUANTUM_IT: BlogPost = {
  slug: IT,
  lang: "it",
  alternate: EN,
  author: "Luke Algers",
  title: "Protezione post-quantum delle email: come MailCripty combina RSA e ML-KEM-768",
  description:
    "Che cosa significa la crittografia post-quantum per le email, perché contano gli attacchi harvest now, decrypt later e come la protezione ibrida RSA-OAEP e ML-KEM-768 di MailCripty protegge nuovi messaggi, allegati e chat.",
  date: "2027-01-24T00:10:00Z",
  dateLabel: "24 gennaio 2027",
  readMinutes: 8,
  takeaways: [
    "La crittografia post-quantum risponde al rischio che futuri computer quantistici possano violare algoritmi a chiave pubblica molto diffusi, come RSA.",
    "MailCripty combina RSA-OAEP con ML-KEM-768, il meccanismo di incapsulamento delle chiavi standardizzato dal NIST in FIPS 203.",
    "AES-256-GCM continua a cifrare il contenuto; il livello ibrido protegge la chiave che lo sblocca.",
    "Per aprire una busta ibrida servono sia il segreto RSA sia quello ML-KEM, combinati tramite HKDF-SHA-256.",
    "La protezione ibrida riguarda i nuovi contenuti cifrati quando il destinatario ha una chiave compatibile; i messaggi precedenti e la posta SMTP ordinaria mantengono le proprie caratteristiche.",
  ],
  sections: [
    {
      id: "why-post-quantum",
      title: "Perché proteggere le email dai futuri computer quantistici?",
      blocks: [
        {
          type: "p",
          text: "Le email possono avere una vita molto lunga. Un contratto, un documento medico, una proposta commerciale riservata o una conversazione personale possono restare sensibili per anni dopo l'invio. Proteggerli soltanto contro i computer di oggi non basta: la durata del segreto può superare quella dell'assunzione crittografica che lo protegge.",
        },
        {
          type: "p",
          text: "La ragione più nota è la strategia chiamata harvest now, decrypt later: raccogliere oggi comunicazioni cifrate e conservarle, sperando che futuri computer quantistici permettano di recuperare le chiavi. L'attaccante non ha bisogno di leggere subito il messaggio perché il danno possa verificarsi in seguito.",
        },
        {
          type: "p",
          text: "I computer quantistici capaci di violare chiavi RSA reali non sono oggi uno strumento quotidiano. Progettare in chiave post-quantum è comunque una precauzione da prendere prima che quella capacità esista: sostituire la crittografia dopo anni di messaggi archiviati non protegge retroattivamente tutto ciò che è già stato catturato.",
        },
      ],
    },
    {
      id: "what-is-ml-kem",
      title: "Che cos'è ML-KEM-768 e che cosa non fa?",
      blocks: [
        {
          type: "p",
          text: "ML-KEM-768 è un meccanismo post-quantum di incapsulamento delle chiavi standardizzato dal NIST in FIPS 203. Serve a stabilire un segreto condiviso usando la chiave pubblica del destinatario, senza trasmettere quel segreto in forma leggibile. Si basa su problemi matematici per i quali non è noto un attacco quantistico generale efficiente paragonabile all'algoritmo di Shor contro RSA.",
        },
        {
          type: "p",
          text: "ML-KEM non sostituisce la cifratura dell'email, non è un computer quantistico e non richiede hardware quantistico. È software ordinario che funziona sui dispositivi già in uso. Il suo scopo è aggiungere un meccanismo di scambio delle chiavi progettato per un futuro in cui gli attacchi quantistici fanno parte del modello di minaccia.",
        },
        {
          type: "table",
          head: ["Livello", "Ruolo in MailCripty", "Che cosa protegge"],
          rows: [
            ["AES-256-GCM", "Cifra e autentica il contenuto", "Testo dei messaggi, allegati e contenuti delle chat"],
            ["RSA-OAEP", "Consegna un segreto indipendente", "Protezione classica a chiave pubblica della chiave del contenuto"],
            ["ML-KEM-768", "Consegna un altro segreto indipendente", "Protezione post-quantum della chiave del contenuto"],
            ["HKDF-SHA-256", "Combina i due segreti", "Derivazione della chiave che avvolge la chiave del contenuto"],
          ],
        },
      ],
    },
    {
      id: "hybrid-envelope",
      title: "Come funziona la busta ibrida di MailCripty?",
      blocks: [
        {
          type: "p",
          text: "MailCripty continua a cifrare i contenuti con AES-256-GCM. Invece di affidare la protezione della chiave AES a un solo meccanismo a chiave pubblica, il formato ibrido crea due segreti indipendenti: uno viene cifrato con RSA-OAEP e l'altro viene stabilito tramite l'incapsulamento ML-KEM-768.",
        },
        {
          type: "p",
          text: "I due segreti vengono combinati con HKDF-SHA-256. La derivazione è legata alla chiave pubblica ML-KEM del destinatario e ai testi cifrati RSA e ML-KEM, così la chiave di avvolgimento appartiene a quella specifica busta. La chiave risultante cifra la chiave AES del contenuto con AES-GCM.",
        },
        {
          type: "p",
          text: "Per aprire una busta ibrida, il destinatario deve recuperare il segreto RSA con la propria chiave privata RSA e decapsulare il segreto ML-KEM con la chiave privata corrispondente. Servono entrambi per derivare la chiave di avvolgimento e sbloccare la chiave del contenuto. Il sistema non dipende quindi dalla sola resistenza di una delle due famiglie di algoritmi.",
        },
        {
          type: "ul",
          items: [
            "La chiave del contenuto resta separata dalle chiavi persistenti dell'account.",
            "Il seme ML-KEM viene generato in modo indipendente dalla chiave RSA.",
            "Il materiale privato ML-KEM resta con il materiale protetto delle chiavi dell'account e non viene inviato come segreto leggibile al server.",
            "La busta ibrida è identificata come versione 3, così i lettori possono distinguerla dai formati precedenti.",
          ],
        },
      ],
    },
    {
      id: "why-hybrid",
      title: "Perché combinare protezione classica e post-quantum invece di sostituire RSA?",
      blocks: [
        {
          type: "p",
          text: "Una progettazione ibrida riduce il rischio di affidare l'intero sistema a una sola nuova assunzione. RSA-OAEP ha una lunga storia operativa, mentre ML-KEM-768 aggiunge protezione contro una classe diversa di attacchi futuri. Richiedere entrambi i segreti significa che un attaccante capace di violare un solo livello non ottiene comunque la chiave del contenuto.",
        },
        {
          type: "p",
          text: "La cifratura ibrida consente anche una transizione graduale. I destinatari le cui chiavi includono ML-KEM possono ricevere la nuova busta, mentre chi possiede chiavi più vecchie può continuare a usare il precedente formato RSA-OAEP. La compatibilità non viene presentata come protezione post-quantum: un messaggio solo RSA resta solo RSA.",
        },
        {
          type: "p",
          text: "Questo approccio viene spesso chiamato agilità crittografica: la capacità di introdurre meccanismi più forti senza rendere illeggibili tutti i messaggi esistenti e senza obbligare ogni corrispondente a cambiare chiavi nello stesso momento.",
        },
      ],
    },
    {
      id: "coverage",
      title: "Quali contenuti MailCripty possono usare la protezione ibrida post-quantum?",
      blocks: [
        {
          type: "p",
          text: "Il formato ibrido è disponibile per nuovi messaggi cifrati, allegati e chat quando la chiave pubblica del destinatario include la componente ML-KEM. Lo stesso principio protegge tipi di contenuto diversi senza trasformare il server in un lettore del testo in chiaro.",
        },
        {
          type: "p",
          text: "Gli account ricevono il materiale aggiuntivo delle chiavi attraverso la cassetta protetta e il flusso di recupero. Il Kit di ripristino è importante perché serve a preservare l'accesso alle chiavi private: la cifratura post-quantum non è utile se il legittimo titolare non può recuperare l'account in modo sicuro.",
        },
        {
          type: "p",
          text: "I messaggi già archiviati non diventano automaticamente ibridi. Restano leggibili nel formato originale, evitando di compromettere gli archivi e chiarendo quale protezione possiede davvero ciascun elemento. Una nuova protezione non va mai descritta come una modifica retroattiva dei vecchi testi cifrati.",
        },
      ],
    },
    {
      id: "limits",
      title: "Quali sono i limiti della protezione post-quantum delle email?",
      blocks: [
        {
          type: "p",
          text: "La cifratura post-quantum non rende ogni email cifrata end-to-end. I normali messaggi SMTP scambiati con fornitori esterni dipendono ancora dall'altro fornitore e dal percorso di trasporto. La busta ibrida di MailCripty protegge i contenuti interni cifrati supportati; non riscrive le proprietà di sicurezza del sistema email più ampio.",
        },
        {
          type: "p",
          text: "Inoltre non nasconde ogni metadato, non impedisce il malware su un dispositivo e non protegge un messaggio dopo che una persona autorizzata lo ha decifrato su un computer compromesso. Indirizzi, orari e informazioni di consegna possono restare rilevanti per la privacy e vanno considerati separatamente.",
        },
        {
          type: "p",
          text: "Infine, nessun algoritmo è una promessa di sicurezza assoluta. Qualità dell'implementazione, generazione casuale, custodia delle chiavi, recupero dell'account e protezione del dispositivo restano essenziali. La crittografia post-quantum è un livello di una progettazione più ampia, non un suo sostituto.",
        },
      ],
    },
    {
      id: "practical-value",
      title: "Perché è importante per persone e organizzazioni già oggi?",
      blocks: [
        {
          type: "p",
          text: "Il valore pratico è il tempo. Un accordo legale, una cartella clinica, una negoziazione commerciale o un archivio personale possono richiedere riservatezza molto dopo il giorno dell'invio. Aggiungere protezione post-quantum ai nuovi contenuti riduce il rischio che i testi cifrati conservati oggi diventino un archivio leggibile domani.",
        },
        {
          type: "p",
          text: "Per le organizzazioni, la domanda importante non è soltanto se un prodotto menziona i computer quantistici. Occorre capire quale algoritmo protegge quale livello, come vengono conservate le chiavi, che cosa accade ai messaggi precedenti e dove si ferma la cifratura. Risposte chiare permettono di valutare la protezione invece di accettare un'etichetta.",
        },
      ],
    },
  ],
  faq: [
    {
      q: "ML-KEM-768 cifra direttamente il testo di un'email?",
      a: "No. AES-256-GCM cifra il contenuto. ML-KEM-768 contribuisce a stabilire uno dei segreti usati per proteggere la chiave AES del contenuto.",
    },
    {
      q: "Perché MailCripty usa ancora RSA se supporta la crittografia post-quantum?",
      a: "La progettazione ibrida usa insieme RSA-OAEP e ML-KEM-768. Per aprire una busta ibrida servono entrambi i segreti, quindi il sistema non dipende da una sola famiglia di algoritmi.",
    },
    {
      q: "I vecchi messaggi MailCripty diventano automaticamente protetti in chiave post-quantum?",
      a: "No. I messaggi esistenti restano nel formato originale. La protezione ibrida riguarda i nuovi contenuti cifrati quando il destinatario dispone di una chiave compatibile.",
    },
    {
      q: "La protezione post-quantum rende cifrata end-to-end anche la posta SMTP esterna?",
      a: "No. La posta ordinaria scambiata con fornitori esterni conserva i limiti di SMTP e del trattamento dell'altro fornitore. La busta ibrida riguarda i contenuti cifrati MailCripty supportati.",
    },
    {
      q: "Serve un computer quantistico per usare ML-KEM?",
      a: "No. ML-KEM funziona come software ordinario sui dispositivi attuali. È progettato per resistere a futuri attacchi quantistici, non per richiedere hardware quantistico.",
    },
    {
      q: "Che cosa succede se un destinatario non ha una chiave ibrida?",
      a: "MailCripty può usare il precedente formato RSA-OAEP per compatibilità. Quel messaggio non va descritto come protetto dalla cifratura ibrida post-quantum.",
    },
  ],
  checklist: {
    title: "Checklist: valutare la protezione post-quantum delle email",
    items: [
      "Verifica se il servizio spiega quale livello è post-quantum e quale cifra il contenuto.",
      "Distingui la protezione ibrida dai messaggi di compatibilità solo RSA.",
      "Chiedi se i vecchi messaggi vengono convertiti oppure restano nel formato originale.",
      "Proteggi Master Password, Kit di ripristino e dispositivi, non soltanto gli algoritmi.",
      "Ricorda che posta SMTP esterna e metadati richiedono valutazioni separate.",
    ],
  },
};
