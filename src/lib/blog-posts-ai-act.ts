import type { BlogPost } from "./blog-posts";

const SLUG_EN = "eu-ai-act-email-encryption-ai-training-2026";
const SLUG_IT = "ai-act-europeo-email-cifrata-addestramento-ia-2026";

export const AI_ACT_POST_EN: BlogPost = {
  slug: SLUG_EN,
  lang: "en",
  alternate: SLUG_IT,
  author: "Luca Algeri",
  title: "EU AI Act (Regulation 2024/1689): what it means for your email and why end-to-end encryption keeps your messages out of AI training",
  description: "The EU AI Act explained for email users: risk levels, the dates after the 2026 Digital Omnibus, the Article 50 transparency duty, and where MailCripty does and does not use AI.",
  date: "2026-12-04",
  dateLabel: "December 4, 2026",
  readMinutes: 12,
  takeaways: [
    "The AI Act (Regulation (EU) 2024/1689) sorts AI systems by risk: prohibited, high-risk, transparency duties, minimal risk.",
    "Article 50 transparency rules have applied since 2 August 2026: people must know when they are talking to an AI.",
    "The 2026 Digital Omnibus (Regulation (EU) 2026/1744) moved high-risk rules to 2 December 2027 and 2 August 2028.",
    "Messages encrypted end-to-end arrive on the server already unreadable, so nobody can analyse them or train a model on them.",
    "A serious provider says exactly where it uses AI. MailCripty uses it in three places and lists them.",
  ],
  sections: [
    { id: "what", title: "What is the AI Act, in plain words?", blocks: [
      { type: "p", text: "Regulation (EU) 2024/1689, known as the AI Act, is the European Union's law on artificial intelligence. It does not regulate a technology as such: it regulates what an AI system is used for, and it asks for more safeguards as the risk for people grows." },
      { type: "table", head: ["Risk level", "What it covers", "What the law requires"], rows: [
        ["Unacceptable", "Social scoring, manipulative techniques, some biometric uses, AI that generates non-consensual intimate content", "Prohibited"],
        ["High", "AI used in areas such as employment, credit, education, essential services, law enforcement", "Risk management, documentation, human oversight, registration"],
        ["Transparency", "Chatbots, AI-generated or manipulated content, deepfakes", "People must be told they are dealing with AI or AI-made content"],
        ["Minimal", "Spam filters, spell-checkers, translation tools and most everyday software", "No specific obligation"],
      ]},
    ]},
    { id: "dates", title: "Which dates matter after the 2026 Digital Omnibus?", blocks: [
      { type: "p", text: "The AI Act entered into force on 1 August 2024 and applies in stages. In July 2026 the Digital Omnibus on AI (Regulation (EU) 2026/1744) changed part of the calendar; the consolidated text on EUR-Lex is dated 27 July 2026." },
      { type: "table", head: ["Date", "What applies"], rows: [
        ["1 August 2024", "The regulation enters into force"],
        ["2 February 2025", "Prohibited practices and definitions"],
        ["2 August 2025", "Governance and obligations for general-purpose AI models"],
        ["2 August 2026", "Article 50 transparency rules; enforcement begins"],
        ["2 December 2026", "End of the grace period for marking AI-generated content on systems already on the market"],
        ["2 December 2027", "High-risk systems listed in Annex III"],
        ["2 August 2028", "High-risk AI embedded in regulated products (Annex I)"],
      ]},
    ]},
    { id: "email", title: "What does AI have to do with email?", blocks: [
      { type: "p", text: "A mailbox is one of the richest collections of personal data a person owns: contracts, invoices, health reports, private conversations. A provider that can read stored mail can also analyse it automatically: to sort it, to suggest replies, to build advertising profiles or to improve its own models." },
      { type: "p", text: "The AI Act does not ban these uses in general. It requires transparency and, for general-purpose models, a public summary of the content used for training. The right to object to the use of your personal data still comes mainly from the GDPR. The practical question for a user is therefore technical: can my provider read my messages at all?" },
    ]},
    { id: "e2ee", title: "Why does encryption on the device change the answer?", blocks: [
      { type: "p", text: "Between MailCripty users, every message is encrypted on the sender's device with AES-256-GCM, and the session key is wrapped with the recipient's RSA-OAEP 2048 public key. The server receives ciphertext only. What cannot be read cannot be analysed, summarised or used to train a model, by us or by anyone who obtained a copy of the database." },
      { type: "p", text: "There is one limit we state openly. Ordinary mail that arrives from other providers such as Gmail or Outlook is not end-to-end encrypted, because the sender does not use our keys. That mail is readable at the moment of delivery, like on any other service." },
      { type: "table", head: ["Question", "Traditional mail", "End-to-end encrypted mail between MailCripty users"], rows: [
        ["Can the provider read stored messages?", "Yes", "No"],
        ["Can content be analysed automatically on the server?", "Yes", "No"],
        ["Can content feed advertising or model training?", "Technically yes; it depends on the provider's policy", "Technically no"],
        ["What protects you?", "A promise in the terms of service", "Mathematics, plus the terms of service"],
      ]},
    ]},
    { id: "where", title: "Where does MailCripty actually use AI?", blocks: [
      { type: "p", text: "Transparency means naming every case, including the less comfortable ones. MailCripty uses automated AI systems in three places." },
      { type: "ul", items: [
        "Translation of emails: it runs on your device with a model downloaded once. The text is not sent to any service.",
        "Support assistant: the help window on the site is answered by an AI system, not by a person. It receives only what you type into that window, never your mailbox.",
        "Spam filter: ordinary mail arriving from outside is checked automatically, also with AI models, for the sole purpose of deciding whether it is spam. Your «spam» and «not spam» reports teach the filter to recognise similar campaigns. End-to-end encrypted messages cannot be analysed.",
      ]},
      { type: "p", text: "All three fall in the minimal-risk or transparency tiers of the AI Act. The same list is published on the /trasparenza page." },
    ]},
    { id: "not", title: "What does MailCripty not do?", blocks: [
      { type: "ul", items: [
        "We do not use your emails, attachments, contacts or chats to train general-purpose AI models.",
        "We do not build advertising profiles from content and we do not sell data.",
        "We do not use biometric recognition, emotion recognition or scoring of people.",
        "We do not take automated decisions with legal effects on users.",
      ]},
    ]},
  ],
  faq: [
    { q: "Does the AI Act forbid training AI on emails?", a: "No. The AI Act requires transparency and documentation, including a public summary of training content for general-purpose models. Whether your personal data may be used is decided mainly by the GDPR. End-to-end encryption makes the question moot for encrypted messages, because the provider cannot read them." },
    { q: "Does MailCripty use my emails to train AI models?", a: "No. Messages between MailCripty users are encrypted on the device and unreadable for us. Ordinary incoming mail is checked by the spam filter only to detect spam, and your spam reports improve that filter; nothing is used to train general-purpose models or for advertising." },
    { q: "Is the support assistant an AI?", a: "Yes. The support window is answered by an AI system and receives only the text you write there. For a human answer, write to info@mailcripty.com or use the contact form: we reply within 24 hours." },
    { q: "Does the translator send my text to external servers?", a: "No. Translation runs on your device with a local model downloaded once." },
    { q: "Does the AI Act replace the GDPR?", a: "No. They apply together: the GDPR protects personal data, the AI Act regulates AI systems according to their risk." },
    { q: "When did the transparency rules start to apply?", a: "Article 50 has applied since 2 August 2026. The 2026 Digital Omnibus postponed the rules for high-risk systems to 2 December 2027 (Annex III) and 2 August 2028 (regulated products)." },
  ],
  checklist: { title: "5 questions to ask your email provider about AI", items: [
    "Can you read my stored messages, or are they encrypted on my device?",
    "Which automated or AI systems analyse my mail, and for what purpose?",
    "Is any content used to train models or to build advertising profiles?",
    "Is your assistant an AI, and what data does it receive?",
    "Where is this written down in a public, dated page?",
  ]},
};

export const AI_ACT_POST_IT: BlogPost = {
  slug: SLUG_IT,
  lang: "it",
  alternate: SLUG_EN,
  author: "Luca Algeri",
  title: "AI Act europeo (Regolamento UE 2024/1689): cosa cambia per la tua email e perché la cifratura E2EE protegge i tuoi messaggi dall'addestramento delle IA",
  description: "L'AI Act spiegato a chi usa la posta elettronica: livelli di rischio, date dopo il Digital Omnibus 2026, obbligo di trasparenza dell'Articolo 50 e dove MailCripty usa o non usa l'IA.",
  date: "2026-12-04",
  dateLabel: "4 dicembre 2026",
  readMinutes: 12,
  takeaways: [
    "L'AI Act (Regolamento (UE) 2024/1689) classifica i sistemi di IA per rischio: vietati, ad alto rischio, con obblighi di trasparenza, a rischio minimo.",
    "Le regole di trasparenza dell'Articolo 50 si applicano dal 2 agosto 2026: chi parla con un'IA deve saperlo.",
    "Il Digital Omnibus 2026 (Regolamento (UE) 2026/1744) ha spostato le regole sull'alto rischio al 2 dicembre 2027 e al 2 agosto 2028.",
    "I messaggi cifrati end-to-end arrivano al server già illeggibili: nessuno può analizzarli né addestrarci un modello.",
    "Un fornitore serio dichiara dove usa l'IA. MailCripty la usa in tre punti e li elenca.",
  ],
  sections: [
    { id: "cose", title: "Che cos'è l'AI Act, in parole semplici?", blocks: [
      { type: "p", text: "Il Regolamento (UE) 2024/1689, detto AI Act, è la legge dell'Unione Europea sull'intelligenza artificiale. Non regola una tecnologia in sé: regola lo scopo per cui un sistema di IA viene usato e chiede più garanzie man mano che cresce il rischio per le persone." },
      { type: "table", head: ["Livello di rischio", "Che cosa riguarda", "Che cosa chiede la legge"], rows: [
        ["Inaccettabile", "Punteggio sociale, tecniche manipolative, alcuni usi biometrici, IA che genera contenuti intimi non consensuali", "Vietato"],
        ["Alto", "IA usata in ambiti come lavoro, credito, istruzione, servizi essenziali, forze dell'ordine", "Gestione del rischio, documentazione, supervisione umana, registrazione"],
        ["Trasparenza", "Chatbot, contenuti generati o manipolati dall'IA, deepfake", "Le persone devono sapere che hanno a che fare con un'IA o con contenuti creati da un'IA"],
        ["Minimo", "Filtri antispam, correttori, strumenti di traduzione e gran parte del software quotidiano", "Nessun obbligo specifico"],
      ]},
    ]},
    { id: "date", title: "Quali date contano dopo il Digital Omnibus 2026?", blocks: [
      { type: "p", text: "L'AI Act è entrato in vigore il 1° agosto 2024 e si applica per fasi. A luglio 2026 il Digital Omnibus sull'IA (Regolamento (UE) 2026/1744) ha modificato parte del calendario; il testo consolidato su EUR-Lex porta la data del 27 luglio 2026." },
      { type: "table", head: ["Data", "Che cosa si applica"], rows: [
        ["1° agosto 2024", "Entrata in vigore del regolamento"],
        ["2 febbraio 2025", "Pratiche vietate e definizioni"],
        ["2 agosto 2025", "Governance e obblighi per i modelli di IA per finalità generali"],
        ["2 agosto 2026", "Regole di trasparenza dell'Articolo 50; iniziano i controlli"],
        ["2 dicembre 2026", "Fine del periodo di tolleranza per marcare i contenuti generati dall'IA nei sistemi già sul mercato"],
        ["2 dicembre 2027", "Sistemi ad alto rischio dell'Allegato III"],
        ["2 agosto 2028", "IA ad alto rischio integrata in prodotti regolamentati (Allegato I)"],
      ]},
    ]},
    { id: "email", title: "Che cosa c'entra l'IA con la posta elettronica?", blocks: [
      { type: "p", text: "Una casella di posta è una delle raccolte di dati personali più ricche che una persona possieda: contratti, fatture, referti, conversazioni private. Un fornitore che può leggere la posta conservata può anche analizzarla in automatico: per ordinarla, suggerire risposte, costruire profili pubblicitari o migliorare i propri modelli." },
      { type: "p", text: "L'AI Act non vieta in generale questi usi. Chiede trasparenza e, per i modelli per finalità generali, un riepilogo pubblico dei contenuti usati per l'addestramento. Il diritto di opporsi all'uso dei propri dati personali deriva ancora soprattutto dal GDPR. Per chi usa la posta la domanda pratica è quindi tecnica: il mio fornitore può leggere i miei messaggi?" },
    ]},
    { id: "e2ee", title: "Perché la cifratura sul dispositivo cambia la risposta?", blocks: [
      { type: "p", text: "Tra utenti MailCripty ogni messaggio viene cifrato sul dispositivo del mittente con AES-256-GCM e la chiave di sessione viene protetta con la chiave pubblica RSA-OAEP 2048 del destinatario. Il server riceve solo testo cifrato. Ciò che non si può leggere non si può analizzare, riassumere né usare per addestrare un modello: né da noi, né da chi ottenesse una copia del database." },
      { type: "p", text: "C'è un limite che dichiariamo apertamente. La posta ordinaria che arriva da altri fornitori, come Gmail o Outlook, non è cifrata end-to-end, perché il mittente non usa le nostre chiavi. Quella posta è leggibile al momento della consegna, come su qualsiasi altro servizio." },
      { type: "table", head: ["Domanda", "Posta tradizionale", "Posta cifrata end-to-end tra utenti MailCripty"], rows: [
        ["Il fornitore può leggere i messaggi conservati?", "Sì", "No"],
        ["I contenuti possono essere analizzati in automatico sul server?", "Sì", "No"],
        ["I contenuti possono alimentare pubblicità o addestramento di modelli?", "Tecnicamente sì; dipende dalle regole del fornitore", "Tecnicamente no"],
        ["Che cosa ti protegge?", "Una promessa nelle condizioni d'uso", "La matematica, oltre alle condizioni d'uso"],
      ]},
    ]},
    { id: "dove", title: "Dove usa davvero l'IA MailCripty?", blocks: [
      { type: "p", text: "Trasparenza significa nominare ogni caso, anche quelli meno comodi. MailCripty usa sistemi automatici di IA in tre punti." },
      { type: "ul", items: [
        "Traduzione delle email: avviene sul tuo dispositivo con un modello scaricato una sola volta. Il testo non viene inviato a nessun servizio.",
        "Assistente di supporto: alla finestra di aiuto del sito risponde un sistema di IA, non una persona. Riceve solo ciò che scrivi in quella finestra, mai la tua casella.",
        "Filtro antispam: la posta ordinaria in arrivo dall'esterno viene controllata in automatico, anche con modelli di IA, al solo scopo di stabilire se è spam. Le tue segnalazioni «spam» e «non è spam» insegnano al filtro a riconoscere campagne simili. I messaggi cifrati end-to-end non possono essere analizzati.",
      ]},
      { type: "p", text: "Tutti e tre rientrano nelle fasce di rischio minimo o di trasparenza dell'AI Act. Lo stesso elenco è pubblicato nella pagina /trasparenza." },
    ]},
    { id: "non", title: "Che cosa non fa MailCripty?", blocks: [
      { type: "ul", items: [
        "Non usiamo email, allegati, contatti o chat per addestrare modelli di IA per finalità generali.",
        "Non costruiamo profili pubblicitari sui contenuti e non vendiamo dati.",
        "Non usiamo riconoscimento biometrico, riconoscimento delle emozioni né punteggi sulle persone.",
        "Non prendiamo decisioni automatizzate con effetti giuridici sugli utenti.",
      ]},
    ]},
  ],
  faq: [
    { q: "L'AI Act vieta di addestrare IA sulle email?", a: "No. L'AI Act chiede trasparenza e documentazione, compreso un riepilogo pubblico dei contenuti di addestramento per i modelli per finalità generali. Se i tuoi dati personali possano essere usati lo stabilisce soprattutto il GDPR. La cifratura end-to-end risolve la questione per i messaggi cifrati, perché il fornitore non può leggerli." },
    { q: "MailCripty usa le mie email per addestrare modelli di IA?", a: "No. I messaggi tra utenti MailCripty sono cifrati sul dispositivo e per noi illeggibili. La posta ordinaria in arrivo viene controllata dal filtro antispam solo per riconoscere lo spam e le tue segnalazioni migliorano quel filtro; nulla viene usato per addestrare modelli per finalità generali o per pubblicità." },
    { q: "L'assistente di supporto è un'IA?", a: "Sì. Alla finestra di supporto risponde un sistema di IA, che riceve solo il testo che scrivi lì. Per una risposta umana scrivi a info@mailcripty.com o usa il modulo contatti: rispondiamo entro 24 ore." },
    { q: "Il traduttore invia il mio testo a server esterni?", a: "No. La traduzione avviene sul tuo dispositivo con un modello locale scaricato una sola volta." },
    { q: "L'AI Act sostituisce il GDPR?", a: "No. Si applicano insieme: il GDPR protegge i dati personali, l'AI Act regola i sistemi di IA in base al rischio." },
    { q: "Da quando valgono le regole di trasparenza?", a: "L'Articolo 50 si applica dal 2 agosto 2026. Il Digital Omnibus 2026 ha rinviato le regole per i sistemi ad alto rischio al 2 dicembre 2027 (Allegato III) e al 2 agosto 2028 (prodotti regolamentati)." },
  ],
  checklist: { title: "5 domande da fare al tuo fornitore di posta sull'IA", items: [
    "Potete leggere i miei messaggi conservati o sono cifrati sul mio dispositivo?",
    "Quali sistemi automatici o di IA analizzano la mia posta, e a quale scopo?",
    "Qualche contenuto viene usato per addestrare modelli o costruire profili pubblicitari?",
    "Il vostro assistente è un'IA, e quali dati riceve?",
    "Dove è scritto tutto questo, in una pagina pubblica e datata?",
  ]},
};
