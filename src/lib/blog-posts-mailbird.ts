import type { BlogPost } from "./blog-posts";

const SLUG_EN = "mailbird-installer-malware-supply-chain-email-security-2026";
const SLUG_IT = "caso-mailbird-malware-aggiornamenti-supply-chain-email-sicura-2026";

export const MAILBIRD_POST_EN: BlogPost = {
  slug: SLUG_EN,
  lang: "en",
  alternate: SLUG_IT,
  author: "Luca Algeri",
  title: "The Mailbird malware incident: what a supply chain attack is and how to protect your email in 2026",
  description: "Official Windows installers and in-app updates of Mailbird Next 4.38.2 carried malware. What is confirmed, what is still unknown, what to do now, and how MailCripty checks its own desktop updates.",
  date: "2026-12-16",
  dateLabel: "December 16, 2026",
  readMinutes: 9,
  takeaways: [
    "Mailbird confirmed that some Windows x64 installers and in-app updates of Mailbird Next 4.38.2 were modified to include malware.",
    "Clean and tampered packages had the same version number, so running 4.38.2 does not by itself prove an infection.",
    "The malware gave an attacker a way into the computer; it was not built specifically to read email.",
    "Version 4.39.1 and later detect and remove the identified malware. For infected computers Mailbird recommends a clean installation of Windows.",
    "An update is safe only if the app checks a signature with a key it already holds, before installing anything.",
  ],
  sections: [
    { id: "what", title: "What happened to Mailbird?", blocks: [
      { type: "p", text: "On 14 December 2026 Mailbird published a security notice signed by its chief executive, Michael Bodekaer. Windows x64 installation and update packages distributed as Mailbird Next 4.38.2 had been modified to include malware. Both direct downloads and updates received inside the app were potentially affected. The news was then covered by BleepingComputer, The Hacker News and The Register." },
      { type: "table", head: ["Fact", "What the company says"], rows: [
        ["Affected product", "Mailbird Next 4.38.2 for Windows x64, released on 19 November 2026"],
        ["Channels", "Installers downloaded from the official site and in-app updates"],
        ["Not affected", "Mac and mobile users"],
        ["How many users", "«A limited number», all informed; no figure given"],
        ["What the malware did", "It gave a potential attacker access to the computer; «broad access malware», not aimed at Mailbird mail or data"],
        ["Fix", "Version 4.39.1 (13 December) detects and removes the identified malware and shows an alert; 4.39.2 (15 December) adds an on-demand check and a new code-signing certificate"],
      ]},
      { type: "p", text: "Some questions are still open. The company has not said how the packages were modified, for how long they were available, or whether the access was actually used on any computer." },
    ]},
    { id: "supply", title: "What is a software supply chain attack?", blocks: [
      { type: "p", text: "It is an attack on the supplier instead of on the final victim. The attacker alters the software before it reaches the user, so the user installs it from the official source and has no reason to be suspicious." },
      { type: "p", text: "This is why the usual advice, «download only from the official site», is necessary but not sufficient. In the Mailbird case the official site and the official update channel were the ones delivering the altered files, with the same version number as the genuine ones." },
    ]},
    { id: "why", title: "Why is an email program such a valuable target?", blocks: [
      { type: "p", text: "A desktop email program usually runs with the same permissions as the user, starts with the computer and keeps on the disk the access tokens of every connected account and a local copy of the messages. Whoever controls that computer can reach the mailbox, and from the mailbox the password resets of almost every other service." },
      { type: "p", text: "The Mailbird malware was not designed for email. It did not need to be: access to the computer is enough to reach everything the user can reach." },
    ]},
    { id: "do", title: "What should you do if you use Mailbird on Windows?", blocks: [
      { type: "p", text: "These are the steps indicated by the company in its notice." },
      { type: "ul", items: [
        "Update to version 4.39.1 or later: the update looks for the identified malware and shows an alert if it finds it.",
        "Run a full scan with an up-to-date antivirus and delete any old 4.38.2 installer you still have.",
        "If malware is found, change the passwords of email and other sensitive accounts from another, trusted device.",
        "Revoke open sessions and app passwords where possible, and turn on multi-factor authentication.",
        "On an infected computer, Mailbird recommends a clean installation of Windows, because removing the malware does not rule out other changes.",
      ]},
      { type: "p", text: "No alert after the update means that this specific malware was not found. It is not a certificate that the computer is clean." },
    ]},
    { id: "verify", title: "How can an update be verified before it is installed?", blocks: [
      { type: "p", text: "A version number is only a label. What identifies a file is its SHA-256 fingerprint, and what proves who produced it is a digital signature. A careful update process checks both, and uses a verification key that is already inside the installed app instead of one downloaded together with the update." },
      { type: "table", head: ["Check", "What it protects against", "What it does not cover"], rows: [
        ["Version number", "Nothing: two different files can carry the same number", "Tampering"],
        ["SHA-256 published on the same server as the file", "Damaged downloads", "An attacker who changes both file and fingerprint"],
        ["Signature checked with a key already inside the app", "A tampered download server", "Theft of the signing key or a compromised build"],
        ["Official stores (Microsoft Store, App Store, Google Play)", "Unsigned or replaced packages", "A compromised build before it reaches the store"],
      ]},
    ]},
    { id: "mailcripty", title: "How does MailCripty handle updates?", blocks: [
      { type: "p", text: "We describe what the software does today, limits included." },
      { type: "ul", items: [
        "In the browser there is nothing to install: MailCripty runs inside the browser's sandbox and cannot read the files of the computer or of other programs.",
        "The desktop app never installs an update by itself. It downloads the package, computes its SHA-256, compares it with the published one and verifies an Ed25519 signature with a public key that is fixed inside the app. Keys sent by the server are never used.",
        "If the fingerprint or the signature does not match, the file is deleted and nothing is installed.",
        "The mailbox is encrypted on the device with AES-256-GCM, and the private key is protected by the Master Password, which never reaches our servers.",
      ]},
      { type: "p", text: "The limits are equally clear. A web app is delivered by the server at every visit, so its security also depends on the integrity of that server. A signature does not help if the signing key is stolen. And end-to-end encryption protects messages on the server and in transit, not on a computer that is already under someone else's control: there, everything the user can read or type can be captured, Master Password included." },
    ]},
  ],
  faq: [
    { q: "Is my computer infected if I have Mailbird Next 4.38.2?", a: "Not necessarily. Genuine and modified packages shared the same version number. Update to 4.39.1 or later: the app looks for the identified malware and shows an alert if it finds it." },
    { q: "Were Mac and mobile users affected?", a: "No. According to Mailbird the incident concerned only Windows x64 packages of version 4.38.2." },
    { q: "Did the malware read the emails?", a: "Mailbird describes it as broad access malware, not aimed at email, and says it cannot confirm whether the access was used. For this reason it recommends changing passwords from a trusted device if malware is found." },
    { q: "Is downloading from the official site enough to be safe?", a: "It is necessary but not enough. In a supply chain attack the official channel itself delivers the altered file. What makes the difference is a signature checked before installation with a key the app already holds." },
    { q: "Is a web app safer than an installed program?", a: "It removes one risk: no program is installed and the browser keeps the page separate from the rest of the computer. It does not remove them all: the code arrives from the server at every visit, so the server must stay intact." },
    { q: "Does end-to-end encryption protect me from malware on my computer?", a: "No. It protects messages on the server and during transmission. On a compromised computer an attacker can see what you see and type." },
  ],
  checklist: { title: "5 questions to ask before installing an email program", items: [
    "Does the app verify a digital signature before installing an update, or only a version number?",
    "Is the verification key inside the app, or downloaded together with the update?",
    "Can I refuse or postpone an update, and is the SHA-256 of each package published?",
    "Is there a version that works in the browser, with nothing to install?",
    "Does the supplier publish dated security notices and a contact for reporting vulnerabilities?",
  ]},
};

export const MAILBIRD_POST_IT: BlogPost = {
  slug: SLUG_IT,
  lang: "it",
  alternate: SLUG_EN,
  author: "Luca Algeri",
  title: "Caso Mailbird: malware negli aggiornamenti ufficiali. Che cos'è un attacco alla supply chain e come proteggere la posta nel 2026",
  description: "Installer ufficiali e aggiornamenti di Mailbird Next 4.38.2 per Windows contenevano malware. Che cosa è confermato, che cosa non si sa ancora, che cosa fare subito e come MailCripty verifica gli aggiornamenti della propria app desktop.",
  date: "2026-12-16",
  dateLabel: "16 dicembre 2026",
  readMinutes: 9,
  takeaways: [
    "Mailbird ha confermato che alcuni installer e aggiornamenti di Mailbird Next 4.38.2 per Windows x64 erano stati modificati per contenere malware.",
    "Pacchetti autentici e alterati avevano lo stesso numero di versione: avere la 4.38.2 non prova da solo l'infezione.",
    "Il malware apriva a un attaccante una via d'accesso al computer; non era costruito in modo specifico per leggere la posta.",
    "La versione 4.39.1 e le successive rilevano e rimuovono il malware identificato. Per i computer colpiti Mailbird consiglia una reinstallazione pulita di Windows.",
    "Un aggiornamento è sicuro solo se l'app controlla una firma con una chiave che possiede già, prima di installare qualsiasi cosa.",
  ],
  sections: [
    { id: "cosa", title: "Che cosa è successo a Mailbird?", blocks: [
      { type: "p", text: "Il 14 dicembre 2026 Mailbird ha pubblicato un avviso di sicurezza firmato dall'amministratore delegato Michael Bodekaer. I pacchetti di installazione e di aggiornamento per Windows x64 distribuiti come Mailbird Next 4.38.2 erano stati modificati per contenere malware. Potevano essere coinvolti sia i download diretti sia gli aggiornamenti ricevuti dall'interno dell'app. La notizia è stata poi ripresa da BleepingComputer, The Hacker News, The Register e, in Italia, da IlSoftware.it e Tom's Hardware." },
      { type: "table", head: ["Fatto", "Che cosa dichiara l'azienda"], rows: [
        ["Prodotto coinvolto", "Mailbird Next 4.38.2 per Windows x64, uscita il 19 novembre 2026"],
        ["Canali", "Installer scaricati dal sito ufficiale e aggiornamenti interni all'app"],
        ["Non coinvolti", "Utenti Mac e mobile"],
        ["Quanti utenti", "«Un numero limitato», tutti avvisati; nessuna cifra"],
        ["Che cosa faceva il malware", "Dava a un possibile attaccante l'accesso al computer; malware «ad accesso ampio», non mirato alla posta o ai dati di Mailbird"],
        ["Rimedio", "La 4.39.1 (13 dicembre) rileva e rimuove il malware identificato e mostra un avviso; la 4.39.2 (15 dicembre) aggiunge un controllo su richiesta e un nuovo certificato di firma del codice"],
      ]},
      { type: "p", text: "Restano domande aperte. L'azienda non ha spiegato come siano stati modificati i pacchetti, per quanto tempo siano rimasti disponibili, né se l'accesso sia stato davvero usato su qualche computer." },
    ]},
    { id: "supply-chain", title: "Che cos'è un attacco alla supply chain del software?", blocks: [
      { type: "p", text: "È un attacco al fornitore invece che alla vittima finale. L'attaccante altera il software prima che arrivi all'utente, che lo installa dalla fonte ufficiale e non ha motivo di sospettare." },
      { type: "p", text: "Per questo il consiglio abituale, «scarica solo dal sito ufficiale», è necessario ma non sufficiente. Nel caso Mailbird erano proprio il sito ufficiale e il canale di aggiornamento ufficiale a consegnare i file alterati, con lo stesso numero di versione di quelli autentici." },
    ]},
    { id: "perche", title: "Perché un programma di posta è un bersaglio così prezioso?", blocks: [
      { type: "p", text: "Un programma di posta installato sul computer lavora di solito con gli stessi permessi dell'utente, parte all'avvio e conserva sul disco i codici di accesso di ogni account collegato e una copia locale dei messaggi. Chi controlla quel computer arriva alla casella, e dalla casella al recupero password di quasi ogni altro servizio." },
      { type: "p", text: "Il malware di Mailbird non era pensato per la posta. Non ne aveva bisogno: l'accesso al computer basta per raggiungere tutto ciò che l'utente può raggiungere." },
    ]},
    { id: "cosa-fare", title: "Che cosa fare se usi Mailbird su Windows?", blocks: [
      { type: "p", text: "Questi sono i passi indicati dall'azienda nel proprio avviso." },
      { type: "ul", items: [
        "Aggiorna alla versione 4.39.1 o successiva: l'aggiornamento cerca il malware identificato e mostra un avviso se lo trova.",
        "Esegui una scansione completa con un antivirus aggiornato ed elimina i vecchi installer 4.38.2 che hai conservato.",
        "Se il malware viene trovato, cambia le password della posta e degli altri account importanti da un altro dispositivo affidabile.",
        "Revoca dove possibile le sessioni aperte e le password per le app, e attiva la verifica a più fattori.",
        "Sul computer colpito Mailbird consiglia una reinstallazione pulita di Windows, perché la rimozione del malware non esclude altre modifiche.",
      ]},
      { type: "p", text: "Nessun avviso dopo l'aggiornamento significa che quel malware specifico non è stato trovato. Non è un certificato che il computer sia pulito." },
    ]},
    { id: "verifica", title: "Come si verifica un aggiornamento prima di installarlo?", blocks: [
      { type: "p", text: "Un numero di versione è solo un'etichetta. Ciò che identifica un file è la sua impronta SHA-256, e ciò che prova chi lo ha prodotto è una firma digitale. Un aggiornamento fatto con cura controlla entrambe, e usa una chiave di verifica già presente nell'app installata, non una scaricata insieme all'aggiornamento." },
      { type: "table", head: ["Controllo", "Da che cosa protegge", "Che cosa non copre"], rows: [
        ["Numero di versione", "Da nulla: due file diversi possono avere lo stesso numero", "La manomissione"],
        ["SHA-256 pubblicato sullo stesso server del file", "Dai download danneggiati", "Un attaccante che cambia sia il file sia l'impronta"],
        ["Firma controllata con una chiave già dentro l'app", "Da un server di download manomesso", "Il furto della chiave di firma o una compilazione compromessa"],
        ["Store ufficiali (Microsoft Store, App Store, Google Play)", "Da pacchetti non firmati o sostituiti", "Una compilazione compromessa prima dell'arrivo sullo store"],
      ]},
    ]},
    { id: "mailcripty", title: "Come gestisce gli aggiornamenti MailCripty?", blocks: [
      { type: "p", text: "Descriviamo ciò che il software fa oggi, limiti compresi." },
      { type: "ul", items: [
        "Nel browser non c'è nulla da installare: MailCripty lavora nello spazio isolato del browser e non può leggere i file del computer o di altri programmi.",
        "L'app desktop non installa mai un aggiornamento da sola. Scarica il pacchetto, ne calcola lo SHA-256, lo confronta con quello pubblicato e verifica una firma Ed25519 con una chiave pubblica fissata dentro l'app. Le chiavi inviate dal server non vengono mai usate.",
        "Se l'impronta o la firma non corrispondono, il file viene eliminato e non viene installato nulla.",
        "La cassetta è cifrata sul dispositivo con AES-256-GCM, e la chiave privata è protetta dalla Master Password, che non arriva mai ai nostri server.",
      ]},
      { type: "p", text: "I limiti sono altrettanto chiari. Una web app viene consegnata dal server a ogni visita, quindi la sua sicurezza dipende anche dall'integrità di quel server. Una firma non aiuta se la chiave di firma viene rubata. E la cifratura end-to-end protegge i messaggi sul server e in transito, non su un computer già sotto il controllo di qualcun altro: lì tutto ciò che l'utente può leggere o digitare può essere catturato, Master Password compresa." },
    ]},
  ],
  faq: [
    { q: "Se ho Mailbird Next 4.38.2 il mio computer è infetto?", a: "Non per forza. Pacchetti autentici e modificati avevano lo stesso numero di versione. Aggiorna alla 4.39.1 o successiva: l'app cerca il malware identificato e mostra un avviso se lo trova." },
    { q: "Gli utenti Mac e mobile sono coinvolti?", a: "No. Secondo Mailbird l'incidente ha riguardato solo i pacchetti Windows x64 della versione 4.38.2." },
    { q: "Il malware ha letto le email?", a: "Mailbird lo descrive come un malware ad accesso ampio, non mirato alla posta, e dichiara di non poter confermare se l'accesso sia stato usato. Per questo consiglia di cambiare le password da un dispositivo affidabile se il malware viene trovato." },
    { q: "Scaricare dal sito ufficiale basta per stare tranquilli?", a: "È necessario ma non basta. In un attacco alla supply chain è proprio il canale ufficiale a consegnare il file alterato. Fa la differenza una firma controllata prima dell'installazione con una chiave che l'app possiede già." },
    { q: "Una web app è più sicura di un programma installato?", a: "Elimina un rischio: non si installa alcun programma e il browser tiene la pagina separata dal resto del computer. Non li elimina tutti: il codice arriva dal server a ogni visita, quindi il server deve restare integro." },
    { q: "La cifratura end-to-end mi protegge da un malware sul mio computer?", a: "No. Protegge i messaggi sul server e durante la trasmissione. Su un computer compromesso un attaccante può vedere ciò che vedi e digiti." },
  ],
  checklist: { title: "5 domande da fare prima di installare un programma di posta", items: [
    "L'app verifica una firma digitale prima di installare un aggiornamento, o solo un numero di versione?",
    "La chiave di verifica è dentro l'app, o viene scaricata insieme all'aggiornamento?",
    "Posso rifiutare o rimandare un aggiornamento, e lo SHA-256 di ogni pacchetto è pubblicato?",
    "Esiste una versione che funziona nel browser, senza installare nulla?",
    "Il fornitore pubblica avvisi di sicurezza datati e un contatto per segnalare vulnerabilità?",
  ]},
};
