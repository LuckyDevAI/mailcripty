import type { BlogPost } from "./blog-posts";

const SLUG_IT = "architettura-sicurezza-mailcripty-argon2id-chiavi-non-esportabili-e2ee";
const SLUG_EN = "mailcripty-security-architecture-argon2id-non-exportable-keys-e2ee";

export const SECURITY_ARCHITECTURE_POST_IT: BlogPost = {
  slug: SLUG_IT,
  lang: "it",
  alternate: SLUG_EN,
  author: "Luca Algeri",
  title: "Architettura di sicurezza MailCripty: Argon2id, chiavi non esportabili e cifratura end-to-end spiegate bene",
  description: "Come MailCripty protegge la Master Password con Argon2id, tiene la chiave privata non esportabile nel browser, lega ogni messaggio alla chiave del destinatario e blocca i pixel di tracciamento. Con parametri dichiarati e limiti detti chiaramente.",
  date: "2026-12-18",
  dateLabel: "18 dicembre 2026",
  readMinutes: 10,
  takeaways: [
    "La Master Password è protetta con Argon2id: 64 MiB di memoria, 3 passate, parallelismo 1, calcolato sul tuo dispositivo.",
    "Dopo lo sblocco la chiave privata resta nel browser come chiave non esportabile: si può usare per decifrare, non copiare.",
    "Ogni nuovo messaggio interno è legato all'impronta della chiave del destinatario: una busta spostata su un'altra chiave non si apre.",
    "Le immagini esterne sono bloccate per ogni mittente nuovo, così i pixel di tracciamento non confermano la lettura.",
    "La posta ordinaria verso e da altri fornitori non è cifrata end-to-end, e alcuni metadati restano leggibili: lo diciamo senza giri di parole.",
  ],
  sections: [
    { id: "quadro", title: "Come protegge i messaggi MailCripty, in breve?", blocks: [
      { type: "p", text: "Tra utenti MailCripty il messaggio viene cifrato nel browser del mittente e si riapre solo in quello del destinatario. Il testo è cifrato con AES-256-GCM usando una chiave casuale diversa per ogni messaggio; quella chiave viene poi chiusa con la chiave pubblica RSA-OAEP a 2048 bit del destinatario. Sui server arriva soltanto il risultato cifrato." },
      { type: "table", head: ["Elemento", "Che cosa usiamo", "Dove avviene"], rows: [
        ["Testo e allegati interni", "AES-256-GCM, chiave casuale per messaggio, vettore iniziale di 12 byte", "Sul dispositivo"],
        ["Scambio della chiave", "RSA-OAEP a 2048 bit con SHA-256", "Sul dispositivo"],
        ["Protezione della chiave privata", "Argon2id (64 MiB, 3 passate, parallelismo 1) + AES-256-GCM", "Sul dispositivo, in un processo separato"],
        ["Identità della chiave", "Impronta SHA-256 della chiave pubblica (RFC 7638)", "Sul dispositivo"],
        ["Email HTML esterne", "Pulizia del codice, riquadro isolato, immagini bloccate", "Sul dispositivo"],
      ]},
      { type: "p", text: "Tutte le operazioni usano la Web Crypto API del browser, cioè le funzioni crittografiche fornite dal browser stesso, e non codice crittografico scritto da noi." },
    ]},
    { id: "argon2id", title: "Perché la Master Password è protetta con Argon2id e non più con PBKDF2?", blocks: [
      { type: "p", text: "Perché Argon2id rende costoso ogni tentativo di indovinare la password, sia in tempo sia in memoria. PBKDF2 richiede solo calcolo, e chi attacca può moltiplicare i tentativi con schede grafiche o chip dedicati. Argon2id obbliga a impegnare 64 MiB di memoria per ogni singolo tentativo: molti tentativi in parallelo diventano molto più cari." },
      { type: "ul", items: [
        "Parametri dichiarati: 64 MiB di memoria, 3 passate, parallelismo 1, chiave risultante di 32 byte, sale casuale di 16 byte per ogni cassetta.",
        "Il calcolo avviene in un Web Worker, un processo separato dalla pagina: l'interfaccia resta reattiva e il Worker viene chiuso appena terminato.",
        "I parametri sono salvati insieme ai dati cifrati e legati a essi: se qualcuno li abbassa per facilitare un attacco, lo sblocco fallisce.",
        "Valori sotto il minimo raccomandato da OWASP (19 MiB) o fuori scala vengono rifiutati prima ancora di iniziare.",
      ]},
      { type: "p", text: "Le cassette create prima di questo aggiornamento erano protette con PBKDF2-HMAC-SHA-256. Non serve fare nulla: al primo sblocco riuscito la chiave viene richiusa con Argon2id, e il vecchio formato viene sostituito solo dopo aver verificato che il nuovo si riapre correttamente." },
      { type: "p", text: "Nelle nostre prove su computer lo sblocco richiede meno di un secondo. Sugli smartphone più lenti può servire qualche secondo: è il prezzo, voluto, di una protezione che rallenta soprattutto chi attacca." },
    ]},
    { id: "chiavi", title: "Che cosa significa che la chiave privata non è esportabile?", blocks: [
      { type: "p", text: "Significa che, dopo lo sblocco, il browser custodisce la chiave privata e permette di usarla per decifrare, ma non di leggerne i byte. Nemmeno il codice della pagina può copiarla altrove." },
      { type: "p", text: "Questo riduce il danno di un eventuale script malevolo: non può portarsi via la chiave per decifrare con calma l'intero archivio. È una riduzione del rischio e non un'immunità: finché la cassetta è sbloccata, un codice ostile in esecuzione nella pagina potrebbe comunque chiedere al browser di decifrare. Per questo la cassetta si blocca da sola dopo alcune ore e richiede di nuovo la Master Password." },
    ]},
    { id: "busta", title: "Come fa un messaggio a essere legato alla chiave del destinatario?", blocks: [
      { type: "p", text: "Ogni nuovo messaggio interno contiene l'impronta della chiave pubblica a cui è destinato, e quell'impronta entra nei dati autenticati di AES-GCM. In pratica la cifratura stessa «sa» per quale chiave è stata fatta: se la busta viene spostata, copiata su un'altra chiave o l'impronta viene alterata, la decifratura fallisce invece di restituire un contenuto sbagliato." },
      { type: "ul", items: [
        "L'impronta è lo SHA-256 della chiave pubblica in forma canonica (RFC 7638), 64 caratteri esadecimali.",
        "Il database rifiuta impronte in formato errato e, dopo l'invio, impedisce di modificare contenuto cifrato e impronta.",
        "I messaggi già presenti nel formato precedente restano leggibili: nulla va riscritto a mano.",
      ]},
    ]},
    { id: "immagini", title: "Come vengono bloccati pixel di tracciamento e contenuti pericolosi nelle email?", blocks: [
      { type: "p", text: "Per ogni mittente nuovo le immagini esterne non vengono scaricate. Un pixel di tracciamento è un'immagine invisibile che, al caricamento, comunica al mittente che hai aperto l'email, quando e da quale indirizzo di rete: se non viene scaricata, non comunica nulla." },
      { type: "ul", items: [
        "Sopra il testo trovi due interruttori su una riga: «Scarica immagini» e «Solo testo / HTML».",
        "Se accendi le immagini per un mittente, la scelta viene salvata nel tuo account e vale per le sue email successive; puoi revocarla quando vuoi.",
        "La scelta vale per l'indirizzo esatto del mittente, mai per l'intero dominio.",
        "Il codice HTML viene ripulito e mostrato in un riquadro isolato dal resto dell'app: niente script, niente moduli, niente fogli di stile o caratteri remoti.",
      ]},
      { type: "p", text: "Anche la traduzione locale delle email rispetta queste regole: sostituisce solo il testo e mostra il risultato nello stesso riquadro isolato." },
    ]},
    { id: "account", title: "Quali protezioni ci sono sull'account, oltre alla cifratura?", blocks: [
      { type: "ul", items: [
        "Password di accesso e Master Password sono separate: la prima ti fa entrare, la seconda apre la cassetta e non lascia mai il dispositivo.",
        "La verifica a due fattori, quando è attiva, protegge anche i dati e le operazioni, non soltanto la schermata di accesso.",
        "Biometria e passkey velocizzano l'accesso all'app, ma non sostituiscono la Master Password.",
        "Datacenter location: Unione Europea come scelta predefinita. Per selezionare Global servono la Master Password e una seconda conferma esplicita. Oggi è una preferenza: non sposta i dati.",
        "Il Recovery Kit è l'unico modo per riaprire la cassetta se dimentichi la Master Password.",
      ]},
    ]},
    { id: "limiti", title: "Che cosa non è protetto dalla cifratura end-to-end?", blocks: [
      { type: "p", text: "Un servizio che scrive «end-to-end» deve dire anche dove quella protezione finisce. Questi sono i limiti reali, oggi." },
      { type: "table", head: ["Aspetto", "Situazione"], rows: [
        ["Posta ordinaria da e verso altri fornitori", "Non è cifrata end-to-end: viaggia come qualsiasi email. Nell'app è segnalata come «Non cifrata»."],
        ["Destinatari esterni", "Per un contenuto riservato si usa l'invio cifrato con link protetto a scadenza; l'invio non cifrato chiede sempre conferma."],
        ["Metadati", "Mittente, destinatari, date e dimensioni servono a consegnare la posta e non sono cifrati end-to-end."],
        ["Codice dell'app web", "Arriva dal server a ogni visita: la protezione presuppone che il server resti integro. È un limite di tutta la crittografia nel browser."],
        ["Dispositivo compromesso", "Un malware sul computer vede ciò che vedi e scrivi: nessuna cifratura lo impedisce."],
        ["Crittografia post-quantistica", "Adottata per lo scambio delle chiavi: nei nuovi messaggi e nelle nuove chat tra account aggiornati RSA è affiancato da ML-KEM-768. Le firme non sono ancora post-quantistiche."],
        ["Audit indipendente", "Non ne abbiamo ancora pubblicato uno. Il codice crittografico è consultabile nella pagina Codice."],
      ]},
    ]},
    { id: "zero", title: "Che cosa vuol dire zero-knowledge, in pratica?", blocks: [
      { type: "p", text: "Vuol dire che non possediamo ciò che serve per leggere la tua posta cifrata. La Master Password non viene mai inviata, la chiave privata arriva ai server solo già cifrata, e non esiste una porta di servizio per recuperarla." },
      { type: "p", text: "La conseguenza va detta chiaramente: se perdi sia la Master Password sia il Recovery Kit, le email cifrate non sono più recuperabili, nemmeno da noi. Conservare il Kit offline, in un luogo sicuro, è parte della sicurezza quanto la cifratura." },
    ]},
  ],
  faq: [
    { q: "Che cos'è Argon2id?", a: "È una funzione che trasforma una password in una chiave di cifratura facendo consumare, di proposito, tempo e memoria. Ha vinto la Password Hashing Competition nel 2015 ed è standardizzata nella RFC 9106. MailCripty la usa con 64 MiB di memoria e 3 passate." },
    { q: "Devo fare qualcosa per passare ad Argon2id?", a: "No. Le cassette nuove nascono già con Argon2id; quelle esistenti vengono aggiornate automaticamente al primo sblocco riuscito con la Master Password." },
    { q: "MailCripty può leggere le mie email?", a: "Non quelle cifrate end-to-end tra utenti MailCripty: sui server c'è solo testo cifrato e la chiave per aprirlo resta sul tuo dispositivo. La posta ordinaria scambiata con altri fornitori, invece, non è cifrata end-to-end." },
    { q: "Se dimentico la Master Password posso recuperarla?", a: "No. Puoi riaprire la cassetta soltanto con il Recovery Kit, che va scaricato e conservato offline. Senza Master Password e senza Kit i messaggi cifrati restano illeggibili per chiunque." },
    { q: "Perché non vedo le immagini in un'email?", a: "Perché per ogni mittente nuovo le immagini esterne sono bloccate, per evitare i pixel di tracciamento. Con l'interruttore «Scarica immagini» le mostri, e la scelta resta salvata per quel mittente." },
    { q: "Una chiave non esportabile mi protegge da un virus sul computer?", a: "No. Impedisce a uno script di copiare la chiave, ma un dispositivo compromesso resta un rischio: tieni aggiornati sistema e browser e blocca la cassetta quando non la usi." },
  ],
  checklist: { title: "Checklist: 7 domande da fare a un fornitore di email «sicura»", items: [
    "Con quale funzione viene protetta la password che apre i dati, e con quali parametri dichiarati?",
    "La chiave privata può essere copiata fuori dal browser o dall'app?",
    "Che cosa resta leggibile sui server: oggetto, destinatari, date?",
    "Che cosa succede quando scrivo a chi usa un altro fornitore?",
    "Le immagini esterne sono bloccate finché non le autorizzo?",
    "Il fornitore può recuperare la mia password? Se sì, può anche leggere i miei dati.",
    "Il codice crittografico è consultabile e c'è un canale per segnalare vulnerabilità?",
  ]},
};

export const SECURITY_ARCHITECTURE_POST_EN: BlogPost = {
  slug: SLUG_EN,
  lang: "en",
  alternate: SLUG_IT,
  author: "Luca Algeri",
  title: "MailCripty security architecture: Argon2id, non-exportable keys and end-to-end encryption explained",
  description: "How MailCripty protects the Master Password with Argon2id, keeps the private key non-exportable in the browser, binds every message to the recipient's key and blocks tracking pixels. With declared parameters and the limits stated plainly.",
  date: "2026-12-18",
  dateLabel: "December 18, 2026",
  readMinutes: 10,
  takeaways: [
    "The Master Password is protected with Argon2id: 64 MiB of memory, 3 passes, parallelism 1, computed on your device.",
    "After unlocking, the private key stays in the browser as a non-exportable key: it can be used to decrypt, not copied.",
    "Every new internal message is bound to the fingerprint of the recipient's key: an envelope moved to another key does not open.",
    "Remote images are blocked for every new sender, so tracking pixels cannot confirm that you opened an Email.",
    "Ordinary mail to and from other providers is not end-to-end encrypted, and some metadata stays readable: we say so plainly.",
  ],
  sections: [
    { id: "overview", title: "How does MailCripty protect messages, in short?", blocks: [
      { type: "p", text: "Between MailCripty users a message is encrypted in the sender's browser and opens only in the recipient's. The text is encrypted with AES-256-GCM using a random key that is different for every message; that key is then sealed with the recipient's 2048-bit RSA-OAEP public key. Only the encrypted result reaches the servers." },
      { type: "table", head: ["Element", "What we use", "Where it happens"], rows: [
        ["Internal text and attachments", "AES-256-GCM, random key per message, 12-byte initialisation vector", "On the device"],
        ["Key exchange", "2048-bit RSA-OAEP with SHA-256", "On the device"],
        ["Private key protection", "Argon2id (64 MiB, 3 passes, parallelism 1) + AES-256-GCM", "On the device, in a separate process"],
        ["Key identity", "SHA-256 fingerprint of the public key (RFC 7638)", "On the device"],
        ["External HTML Emails", "Code clean-up, isolated frame, images blocked", "On the device"],
      ]},
      { type: "p", text: "Every operation uses the browser's Web Crypto API, the cryptographic functions supplied by the browser itself, and not cryptographic code written by us." },
    ]},
    { id: "argon2id", title: "Why is the Master Password protected with Argon2id instead of PBKDF2?", blocks: [
      { type: "p", text: "Because Argon2id makes every attempt to guess the password expensive in both time and memory. PBKDF2 only needs computation, and an attacker can multiply attempts with graphics cards or dedicated chips. Argon2id forces 64 MiB of memory to be committed for each single attempt, so many attempts in parallel become far more costly." },
      { type: "ul", items: [
        "Declared parameters: 64 MiB of memory, 3 passes, parallelism 1, 32-byte derived key, a random 16-byte salt for each mailbox.",
        "The computation runs in a Web Worker, a process separate from the page: the interface stays responsive and the Worker is closed as soon as it finishes.",
        "The parameters are stored with the encrypted data and bound to it: if someone lowers them to make an attack easier, unlocking fails.",
        "Values below the minimum recommended by OWASP (19 MiB) or out of range are rejected before anything starts.",
      ]},
      { type: "p", text: "Mailboxes created before this update were protected with PBKDF2-HMAC-SHA-256. There is nothing to do: at the first successful unlock the key is sealed again with Argon2id, and the old format is replaced only after checking that the new one opens correctly." },
      { type: "p", text: "In our tests on a computer, unlocking takes less than a second. On slower smartphones it can take a few seconds: that is the intended price of a protection that slows down attackers most of all." },
    ]},
    { id: "keys", title: "What does a non-exportable private key mean?", blocks: [
      { type: "p", text: "It means that, after unlocking, the browser holds the private key and lets it be used to decrypt, but does not let anyone read its bytes. Not even the page's own code can copy it elsewhere." },
      { type: "p", text: "This limits the damage a malicious script could do: it cannot carry the key away and decrypt the whole archive at leisure. It is a risk reduction, not immunity: while the mailbox is unlocked, hostile code running in the page could still ask the browser to decrypt. That is why the mailbox locks itself after a few hours and asks for the Master Password again." },
    ]},
    { id: "envelope", title: "How is a message bound to the recipient's key?", blocks: [
      { type: "p", text: "Every new internal message carries the fingerprint of the public key it is meant for, and that fingerprint goes into the authenticated data of AES-GCM. In practice the encryption itself «knows» which key it was made for: if the envelope is moved, copied onto another key or the fingerprint is altered, decryption fails instead of returning the wrong content." },
      { type: "ul", items: [
        "The fingerprint is the SHA-256 of the public key in canonical form (RFC 7638), 64 hexadecimal characters.",
        "The database rejects malformed fingerprints and, once a message is sent, prevents changes to the encrypted content and the fingerprint.",
        "Messages already stored in the previous format remain readable: nothing has to be rewritten by hand.",
      ]},
    ]},
    { id: "images", title: "How are tracking pixels and dangerous content blocked in Emails?", blocks: [
      { type: "p", text: "For every new sender, remote images are not downloaded. A tracking pixel is an invisible image that, when loaded, tells the sender that you opened the Email, when, and from which network address: if it is never downloaded, it tells nothing." },
      { type: "ul", items: [
        "Above the text there are two switches on one line: «Download images» and «Plain text / HTML».",
        "If you turn images on for a sender, the choice is saved in your account and applies to their later Emails; you can revoke it at any time.",
        "The choice applies to the sender's exact address, never to the whole domain.",
        "The HTML code is cleaned and shown in a frame isolated from the rest of the app: no scripts, no forms, no remote style sheets or fonts.",
      ]},
      { type: "p", text: "Local translation of Emails follows the same rules: it replaces only the text and shows the result in the same isolated frame." },
    ]},
    { id: "account", title: "What protects the account, besides encryption?", blocks: [
      { type: "ul", items: [
        "Sign-in password and Master Password are separate: the first lets you in, the second opens the mailbox and never leaves the device.",
        "Two-factor verification, when enabled, also protects data and operations, not just the sign-in screen.",
        "Biometrics and passkeys speed up access to the app, but do not replace the Master Password.",
        "Datacenter location: European Union by default. Selecting Global requires the Master Password and a second explicit confirmation. Today it is a preference: it does not move data.",
        "The Recovery Kit is the only way to reopen the mailbox if you forget the Master Password.",
      ]},
    ]},
    { id: "limits", title: "What is not protected by end-to-end encryption?", blocks: [
      { type: "p", text: "A service that writes «end-to-end» must also say where that protection ends. These are the real limits today." },
      { type: "table", head: ["Aspect", "Situation"], rows: [
        ["Ordinary mail to and from other providers", "It is not end-to-end encrypted: it travels like any Email. The app labels it «Not encrypted»."],
        ["Outside recipients", "For confidential content use encrypted sending with a protected, expiring link; unencrypted sending always asks for confirmation."],
        ["Metadata", "Sender, recipients, dates and sizes are needed to deliver mail and are not end-to-end encrypted."],
        ["Web app code", "It arrives from the server at every visit: the protection assumes the server stays intact. This is a limit of all in-browser cryptography."],
        ["Compromised device", "Malware on the computer sees what you see and type: no encryption prevents that."],
        ["Post-quantum cryptography", "Adopted for key exchange: in new messages and chats between updated accounts, RSA is paired with ML-KEM-768. Signatures are not post-quantum yet."],
        ["Independent audit", "We have not published one yet. The cryptographic code can be read on the Code page."],
      ]},
    ]},
    { id: "zero", title: "What does zero-knowledge mean in practice?", blocks: [
      { type: "p", text: "It means we do not hold what is needed to read your encrypted mail. The Master Password is never sent, the private key reaches the servers only already encrypted, and there is no service door to recover it." },
      { type: "p", text: "The consequence must be stated clearly: if you lose both the Master Password and the Recovery Kit, encrypted Emails can no longer be recovered, not even by us. Keeping the Kit offline in a safe place is as much a part of security as the encryption." },
    ]},
  ],
  faq: [
    { q: "What is Argon2id?", a: "It is a function that turns a password into an encryption key while deliberately consuming time and memory. It won the Password Hashing Competition in 2015 and is standardised in RFC 9106. MailCripty uses it with 64 MiB of memory and 3 passes." },
    { q: "Do I have to do anything to move to Argon2id?", a: "No. New mailboxes start with Argon2id; existing ones are upgraded automatically at the first successful unlock with the Master Password." },
    { q: "Can MailCripty read my Emails?", a: "Not the ones end-to-end encrypted between MailCripty users: the servers hold only ciphertext and the key to open it stays on your device. Ordinary mail exchanged with other providers, however, is not end-to-end encrypted." },
    { q: "If I forget the Master Password, can I recover it?", a: "No. You can reopen the mailbox only with the Recovery Kit, which must be downloaded and kept offline. Without the Master Password and the Kit, encrypted messages stay unreadable for everyone." },
    { q: "Why can't I see the images in an Email?", a: "Because remote images are blocked for every new sender, to avoid tracking pixels. The «Download images» switch shows them, and the choice stays saved for that sender." },
    { q: "Does a non-exportable key protect me from a virus on my computer?", a: "No. It stops a script from copying the key, but a compromised device remains a risk: keep the system and browser up to date and lock the mailbox when you are not using it." },
  ],
  checklist: { title: "Checklist: 7 questions to ask a «secure» Email provider", items: [
    "Which function protects the password that opens the data, and with which declared parameters?",
    "Can the private key be copied out of the browser or app?",
    "What stays readable on the servers: subject, recipients, dates?",
    "What happens when I write to someone on another provider?",
    "Are remote images blocked until I allow them?",
    "Can the provider recover my password? If so, it can also read my data.",
    "Is the cryptographic code available to read, and is there a channel for reporting vulnerabilities?",
  ]},
};
