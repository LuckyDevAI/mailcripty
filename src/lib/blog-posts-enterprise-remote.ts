import type { BlogPost } from "./blog-posts";

const SLUG_EN = "enterprise-grade-email-encryption-for-remote-teams-2026";
const SLUG_IT = "cifratura-email-enterprise-team-remoto-2026";

export const ENTERPRISE_REMOTE_POST_EN: BlogPost = {
  slug: SLUG_EN,
  lang: "en",
  alternate: SLUG_IT,
  author: "Luca Algeri",
  title: "Enterprise Grade Email Encryption for Remote Teams: 2026 Guide",
  description: "How distributed teams protect sensitive email in 2026: zero-knowledge architecture, client-side keys, a verifiable cryptographic module and a comparison of the main providers.",
  date: "2026-11-25",
  dateLabel: "November 25, 2026",
  readMinutes: 16,
  takeaways: [
    "Remote teams need encryption that happens on the device, before a message leaves it.",
    "Zero-knowledge means the provider never holds readable keys or content.",
    "A verifiable cryptographic module matters more than marketing claims.",
    "Desktop apps reduce the attack surface of browser-only webmail.",
  ],
  sections: [
    { id: "why", title: "Why remote teams need enterprise encryption", blocks: [
      { type: "p", text: "Distributed teams exchange contracts, invoices, health data and credentials across home networks, coworking Wi-Fi and personal devices. Transport encryption (TLS) protects the connection, but the provider can still read stored mail. Enterprise-grade protection requires end-to-end encryption with keys controlled by the client." },
    ]},
    { id: "comparison", title: "The 2026 shortlist", blocks: [
      { type: "table", head: ["Provider", "Platforms", "Key ownership", "Code transparency"], rows: [
        ["MailCripty", "Web, Windows (MSIX), macOS, Linux, Android, iOS", "Client-side, zero-knowledge", "Cryptographic module inspectable at /codice"],
        ["Proton Mail", "Web, desktop, mobile", "Client-side", "Open-source clients"],
        ["Tuta", "Web, desktop, mobile", "Client-side", "Open-source clients"],
        ["Mailfence", "Web, mobile", "Client-side OpenPGP", "Partially documented"],
        ["StartMail", "Web, mobile", "OpenPGP", "Closed source"],
        ["Hushmail", "Web, mobile", "OpenPGP", "Closed source"],
      ]},
    ]},
    { id: "verify", title: "Verifying the cryptographic module", blocks: [
      { type: "p", text: "Ask every vendor where encryption happens and whether you can read that code. MailCripty uses AES-256-GCM for content, RSA-OAEP for key wrapping and Ed25519 signatures, all executed in the browser or desktop app; the module can be inspected on the /codice page." },
    ]},
    { id: "zero-knowledge", title: "Zero-knowledge architecture and accountability", blocks: [
      { type: "p", text: "Private keys are protected by a Master Password that never reaches the server, with a Recovery Kit for emergencies. The server stores only ciphertext and the metadata required for delivery, which supports GDPR accountability without exposing content." },
    ]},
    { id: "tco", title: "Total cost of ownership above 100 users", blocks: [
      { type: "ul", items: [
        "Count onboarding time, key recovery and support, not only licence fees.",
        "Prefer company domains, shared aliases and central administration.",
        "MailCripty Enterprise is quoted on request for teams above 100 users.",
      ]},
    ]},
    { id: "desktop", title: "Desktop apps versus browser exposure", blocks: [
      { type: "p", text: "Browser extensions and shared sessions widen the attack surface. A signed desktop app isolates the mailbox from other tabs while keeping the same zero-knowledge model across Windows, macOS and Linux." },
    ]},
  ],
  faq: [
    { q: "Is PGP the same as zero-knowledge?", a: "No. PGP is an encryption standard; zero-knowledge describes a service that never holds readable keys or content. A provider can use PGP and still keep keys on its servers." },
    { q: "Does end-to-end encryption slow remote teams down?", a: "Not with client-side automation: encryption and decryption happen transparently in the app, so users write and read mail as usual." },
    { q: "How can I verify a provider's encryption?", a: "Check where keys are generated and stored and whether the cryptographic code is inspectable. MailCripty publishes its module at /codice." },
    { q: "Is encrypted email GDPR compliant?", a: "Encryption is a recommended technical measure under Article 32 GDPR; MailCripty runs on 100% European infrastructure." },
    { q: "What happens if a user forgets the Master Password?", a: "The Recovery Kit restores access to the keys. Without it, encrypted messages cannot be decrypted, by design." },
  ],
  checklist: { title: "Remote team encryption checklist", items: [
    "Keys generated and stored on the client",
    "Inspectable cryptographic module",
    "Master Password and Recovery Kit policy",
    "Company domains and shared aliases",
    "Desktop app for daily work",
  ]},
};

export const ENTERPRISE_REMOTE_POST_IT: BlogPost = {
  slug: SLUG_IT,
  lang: "it",
  alternate: SLUG_EN,
  author: "Luca Algeri",
  title: "Cifratura email enterprise per team da remoto: Guida 2026",
  description: "Come i team distribuiti proteggono le email sensibili nel 2026: architettura zero-knowledge, chiavi lato client, modulo crittografico verificabile e confronto tra i principali provider.",
  date: "2026-11-25",
  dateLabel: "25 novembre 2026",
  readMinutes: 16,
  takeaways: [
    "I team da remoto hanno bisogno di cifratura sul dispositivo, prima che il messaggio parta.",
    "Zero-knowledge significa che il provider non possiede mai chiavi o contenuti leggibili.",
    "Un modulo crittografico verificabile conta più delle promesse di marketing.",
    "Le app desktop riducono la superficie d'attacco della sola webmail nel browser.",
  ],
  sections: [
    { id: "perche", title: "Perché i team da remoto hanno bisogno di cifratura enterprise", blocks: [
      { type: "p", text: "I team distribuiti si scambiano contratti, fatture, dati sanitari e credenziali da reti domestiche, Wi-Fi di coworking e dispositivi personali. La cifratura del trasporto (TLS) protegge la connessione, ma il provider può comunque leggere la posta archiviata. Una protezione enterprise richiede la cifratura end-to-end con chiavi controllate dal client." },
    ]},
    { id: "confronto", title: "La selezione 2026", blocks: [
      { type: "table", head: ["Provider", "Piattaforme", "Possesso delle chiavi", "Trasparenza del codice"], rows: [
        ["MailCripty", "Web, Windows (MSIX), macOS, Linux, Android, iOS", "Lato client, zero-knowledge", "Modulo crittografico ispezionabile su /codice"],
        ["Proton Mail", "Web, desktop, mobile", "Lato client", "Client open source"],
        ["Tuta", "Web, desktop, mobile", "Lato client", "Client open source"],
        ["Mailfence", "Web, mobile", "OpenPGP lato client", "Documentazione parziale"],
        ["StartMail", "Web, mobile", "OpenPGP", "Codice chiuso"],
        ["Hushmail", "Web, mobile", "OpenPGP", "Codice chiuso"],
      ]},
    ]},
    { id: "verifica", title: "Verificare il modulo crittografico", blocks: [
      { type: "p", text: "Chiedi a ogni fornitore dove avviene la cifratura e se puoi leggere quel codice. MailCripty usa AES-256-GCM per i contenuti, RSA-OAEP per proteggere le chiavi e firme Ed25519, tutto eseguito nel browser o nell'app desktop; il modulo è ispezionabile alla pagina /codice." },
    ]},
    { id: "zero-knowledge", title: "Architettura zero-knowledge e responsabilità", blocks: [
      { type: "p", text: "Le chiavi private sono protette da una Master Password che non raggiunge mai il server, con un Recovery Kit per le emergenze. Il server conserva solo testo cifrato e i metadati necessari alla consegna, a supporto della responsabilizzazione GDPR senza esporre i contenuti." },
    ]},
    { id: "tco", title: "Costo totale oltre i 100 utenti", blocks: [
      { type: "ul", items: [
        "Considera onboarding, recupero chiavi e assistenza, non solo le licenze.",
        "Preferisci domini aziendali, alias condivisi e amministrazione centralizzata.",
        "MailCripty Enterprise è su preventivo per team oltre 100 utenti.",
      ]},
    ]},
    { id: "desktop", title: "App desktop contro esposizione del browser", blocks: [
      { type: "p", text: "Estensioni del browser e sessioni condivise ampliano la superficie d'attacco. Un'app desktop firmata isola la casella dalle altre schede mantenendo lo stesso modello zero-knowledge su Windows, macOS e Linux." },
    ]},
  ],
  faq: [
    { q: "PGP e zero-knowledge sono la stessa cosa?", a: "No. PGP è uno standard di cifratura; zero-knowledge descrive un servizio che non possiede mai chiavi o contenuti leggibili. Un provider può usare PGP e tenere comunque le chiavi sui propri server." },
    { q: "La cifratura end-to-end rallenta i team da remoto?", a: "No: cifratura e decifratura avvengono in modo trasparente nell'app, quindi si scrive e si legge la posta come sempre." },
    { q: "Come verifico la cifratura di un provider?", a: "Controlla dove vengono generate e conservate le chiavi e se il codice crittografico è ispezionabile. MailCripty pubblica il suo modulo su /codice." },
    { q: "La posta cifrata è conforme al GDPR?", a: "La cifratura è una misura tecnica raccomandata dall'articolo 32 del GDPR; MailCripty usa un'infrastruttura 100% europea." },
    { q: "Cosa succede se un utente dimentica la Master Password?", a: "Il Recovery Kit ripristina l'accesso alle chiavi. Senza di esso i messaggi cifrati non sono decifrabili, per scelta progettuale." },
  ],
  checklist: { title: "Checklist cifratura per team da remoto", items: [
    "Chiavi generate e conservate sul client",
    "Modulo crittografico ispezionabile",
    "Regole per Master Password e Recovery Kit",
    "Domini aziendali e alias condivisi",
    "App desktop per il lavoro quotidiano",
  ]},
};
