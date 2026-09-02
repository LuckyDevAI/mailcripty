// Traduzioni della landing pubblica /home e del chatbot di supporto.
type Dict = Record<string, string>;

const it: Dict = {
  "home.nav.plans": "Piani",
  "home.nav.create": "Crea account",
  "home.hero.h1a": "La tua posta non è un cartellone pubblicitario.",
  "home.hero.h1b": "Rendila illeggibile a chiunque tranne a te.",
  "home.hero.desc":
    "Contratti, contabili di bonifico, dati fiscali e comunicazioni confidenziali. Ogni giorno le email standard viaggiano in chiaro. MailCripty protegge aziende e privati con crittografia end-to-end a prova di intercettazione. Zero tracking, zero compromessi.",
  "home.hero.cta1": "Crea il tuo account sicuro",
  "home.hero.cta2": "Scopri i piani per aziende",
  "home.hero.proof":
    "Nessuna carta di credito richiesta per la prova · Conforme a GDPR, HIPAA e standard zero-knowledge",
  "home.problem.title": "Il Problema: l'illusione della sicurezza via email",
  "home.problem.desc":
    "Inviare un'email tradizionale equivale a spedire una cartolina postale: chiunque si trovi lungo il tragitto (provider di rete, server terzi, attaccanti man-in-the-middle) può leggerne il contenuto.",
  "home.problem.1t": "Fatture e coordinate bancarie",
  "home.problem.1d":
    "Facili prede per attacchi di tipo BEC (Business Email Compromise) e deviazione pagamenti.",
  "home.problem.2t": "Accordi e NDA",
  "home.problem.2d":
    "Proprietà intellettuale esposta su server commerciali che indicizzano le caselle di posta.",
  "home.problem.3t": "Dati personali e documenti",
  "home.problem.3d":
    "Codici fiscali, carte d'identità e ricevute archiviati a tempo indeterminato e rivenduti ai data broker.",
  "home.cmp.title": "Perché MailCripty: architettura a conoscenza zero",
  "home.cmp.col1": "Caratteristica",
  "home.cmp.col2": "Email tradizionale",
  "home.cmp.r1f": "Crittografia End-to-End",
  "home.cmp.r1a": "Rara o parziale (solo in transito TLS)",
  "home.cmp.r1b": "Sempre attiva (chiavi sul dispositivo)",
  "home.cmp.r2f": "Accesso del Provider",
  "home.cmp.r2a": "Legge e analizza i metadati per i profili pubblicitari",
  "home.cmp.r2b": "Zero-Knowledge: nemmeno noi leggiamo i dati",
  "home.cmp.r3f": "Tracking & Pixel spia",
  "home.cmp.r3a": "Integrati per tracciare aperture e IP",
  "home.cmp.r3b": "Bloccati alla radice (no tracking)",
  "home.cmp.r4f": "Allegati sensibili",
  "home.cmp.r4a": "Esposti sul cloud non cifrato",
  "home.cmp.r4b": "Crittografati prima dell'invio",
  "home.biz.title": "Per le Aziende",
  "home.biz.1t": "Protezione Legale e Fiscale",
  "home.biz.1d": "Contratti, bilanci provvisori e buste paga al sicuro da infiltrazioni e data leak.",
  "home.biz.2t": "Gestione Centralizzata",
  "home.biz.2d":
    "Console per il controllo degli accessi del team, conservazione sicura e conformità automatica al GDPR.",
  "home.biz.3t": "Dominio Personalizzato",
  "home.biz.3d":
    "Utilizza il tuo dominio aziendale (@tuaazienda.com) con la corazza crittografica di MailCripty.",
  "home.priv.title": "Per i Privati",
  "home.priv.1t": "Privacy Senza Configurazione",
  "home.priv.1d":
    "Nessun software complicato o scambio manuale di chiavi PGP. Funziona al primo clic da web e app.",
  "home.priv.2t": "Stop al Profiling",
  "home.priv.2d":
    "Elimina i pixel di tracciamento nelle newsletter e impedisce che le tue abitudini di spesa diventino lead pubblicitari.",
  "home.priv.3t": "Archiviazione Sicura",
  "home.priv.3d": "Uno spazio protetto per ricevute di bonifici, rogiti e referti medici.",
  "home.net.title": "Proteggi tutta la tua rete: avvisa clienti e partner",
  "home.net.desc":
    "La vera sicurezza è una strada a doppio senso: un canale cifrato serve a poco se l'altra parte risponde da una casella vulnerabile.",
  "home.net.1t": "Invita i tuoi interlocutori",
  "home.net.1d":
    "Invia un invito diretto a colleghi, commercialisti, clienti e fornitori con un clic dalla tua dashboard.",
  "home.net.2t": "Firma crittografata automatica",
  "home.net.2d":
    'Aggiungi a fondo pagina il badge "Questa comunicazione è protetta da MailCripty.com — Passa anche tu alla posta blindata".',
  "home.net.3t": "Onboarding immediato per chi ti risponde",
  "home.net.3d":
    "I tuoi contatti possono leggere e rispondere ai tuoi messaggi cifrati istantaneamente, creando un account di prova gratuito in 30 secondi.",
  "home.steps.title": "Come funziona in 3 step",
  "home.steps.1t": "Scrivi",
  "home.steps.1d":
    "Componi il messaggio e allega file di qualsiasi dimensione dalla web app o dal client dedicato.",
  "home.steps.2t": "Cifra",
  "home.steps.2d":
    "MailCripty applica la cifratura a livello locale sul tuo dispositivo prima che i dati tocchino la rete.",
  "home.steps.3t": "Invia",
  "home.steps.3d":
    "Solo il destinatario possiede la chiave privata univoca per decifrare il testo e gli allegati.",
  "home.cta.title":
    "La riservatezza non è un'opzione per pochi, è il nuovo standard di sicurezza. Avvisa i tuoi clienti e contatti: prova",
  "home.cta.b1": "Inizia subito con MailCripty",
  "home.cta.b2": "Invita un contatto o fornitore",
  "home.link.whitepaper": "Documentazione crittografica (Whitepaper)",
  "home.link.audit": "Audit di sicurezza",
  "home.link.gdpr": "Conformità GDPR",
  "home.link.terms": "Termini di servizio",
  "support.title": "Supporto",
  "support.welcome":
    "Ciao! Sono l'assistente MailCripty. Chiedimi di crittografia, piani, alias, app desktop o account.",
  "support.placeholder": "Scrivi la tua domanda…",
  "support.writing": "Sto scrivendo…",
  "support.close": "Chiudi supporto",
  "support.error": "Connessione non riuscita. Riprova tra poco.",
  "support.faq1": "Cos'è la Master Password?",
  "support.faq2": "Quali piani sono disponibili?",
  "support.faq3": "Come creo un alias?",
  "support.faq4": "Posso scrivere a email non cifrate?",
};

const en: Dict = {
  "home.nav.plans": "Plans",
  "home.nav.create": "Create account",
  "home.hero.h1a": "Your mail is not a billboard.",
  "home.hero.h1b": "Make it unreadable to everyone but you.",
  "home.hero.desc":
    "Contracts, payment receipts, tax data and confidential communications. Every day standard email travels in plain text. MailCripty protects companies and individuals with interception-proof end-to-end encryption. Zero tracking, zero compromises.",
  "home.hero.cta1": "Create your secure account",
  "home.hero.cta2": "Discover business plans",
  "home.hero.proof":
    "No credit card required for the trial · Compliant with GDPR, HIPAA and zero-knowledge standards",
  "home.problem.title": "The problem: the illusion of email security",
  "home.problem.desc":
    "Sending a traditional email is like mailing a postcard: anyone along the way (network providers, third-party servers, man-in-the-middle attackers) can read its contents.",
  "home.problem.1t": "Invoices and bank details",
  "home.problem.1d": "Easy prey for BEC (Business Email Compromise) attacks and payment diversion.",
  "home.problem.2t": "Agreements and NDAs",
  "home.problem.2d":
    "Intellectual property exposed on commercial servers that index mailboxes.",
  "home.problem.3t": "Personal data and documents",
  "home.problem.3d":
    "Tax codes, ID cards and receipts stored indefinitely and resold to data brokers.",
  "home.cmp.title": "Why MailCripty: zero-knowledge architecture",
  "home.cmp.col1": "Feature",
  "home.cmp.col2": "Traditional email",
  "home.cmp.r1f": "End-to-end encryption",
  "home.cmp.r1a": "Rare or partial (TLS in transit only)",
  "home.cmp.r1b": "Always on (keys on your device)",
  "home.cmp.r2f": "Provider access",
  "home.cmp.r2a": "Reads and analyses metadata for ad profiles",
  "home.cmp.r2b": "Zero-knowledge: not even we read your data",
  "home.cmp.r3f": "Tracking & spy pixels",
  "home.cmp.r3a": "Built in to track opens and IPs",
  "home.cmp.r3b": "Blocked at the root (no tracking)",
  "home.cmp.r4f": "Sensitive attachments",
  "home.cmp.r4a": "Exposed on unencrypted cloud storage",
  "home.cmp.r4b": "Encrypted before sending",
  "home.biz.title": "For businesses",
  "home.biz.1t": "Legal and tax protection",
  "home.biz.1d": "Contracts, draft balance sheets and payslips safe from intrusion and data leaks.",
  "home.biz.2t": "Centralised management",
  "home.biz.2d":
    "Console for team access control, secure retention and automatic GDPR compliance.",
  "home.biz.3t": "Custom domain",
  "home.biz.3d": "Use your company domain (@yourcompany.com) with MailCripty's encryption armour.",
  "home.priv.title": "For individuals",
  "home.priv.1t": "Privacy with no setup",
  "home.priv.1d":
    "No complicated software or manual PGP key exchange. It works from the first click on web and app.",
  "home.priv.2t": "Stop profiling",
  "home.priv.2d":
    "Removes tracking pixels in newsletters and prevents your spending habits from becoming advertising leads.",
  "home.priv.3t": "Secure archiving",
  "home.priv.3d": "A protected space for transfer receipts, deeds and medical reports.",
  "home.net.title": "Protect your whole network: alert clients and partners",
  "home.net.desc":
    "Real security is a two-way street: an encrypted channel is of little use if the other side replies from a vulnerable mailbox.",
  "home.net.1t": "Invite your contacts",
  "home.net.1d":
    "Send a direct invitation to colleagues, accountants, clients and suppliers with one click from your dashboard.",
  "home.net.2t": "Automatic encrypted signature",
  "home.net.2d":
    'Add the badge "This communication is protected by MailCripty.com — Switch to armoured mail too" at the bottom of your messages.',
  "home.net.3t": "Instant onboarding for those who reply",
  "home.net.3d":
    "Your contacts can read and reply to your encrypted messages instantly by creating a free trial account in 30 seconds.",
  "home.steps.title": "How it works in 3 steps",
  "home.steps.1t": "Write",
  "home.steps.1d":
    "Compose your message and attach files of any size from the web app or dedicated client.",
  "home.steps.2t": "Encrypt",
  "home.steps.2d":
    "MailCripty encrypts locally on your device before the data ever touches the network.",
  "home.steps.3t": "Send",
  "home.steps.3d":
    "Only the recipient holds the unique private key to decrypt the text and attachments.",
  "home.cta.title":
    "Confidentiality is not an option for the few, it is the new security standard. Tell your clients and contacts: try",
  "home.cta.b1": "Start now with MailCripty",
  "home.cta.b2": "Invite a contact or supplier",
  "home.link.whitepaper": "Cryptographic documentation (whitepaper)",
  "home.link.audit": "Security audit",
  "home.link.gdpr": "GDPR compliance",
  "home.link.terms": "Terms of service",
  "support.title": "Support",
  "support.welcome":
    "Hi! I'm the MailCripty assistant. Ask me about encryption, plans, aliases, the desktop app or your account.",
  "support.placeholder": "Type your question…",
  "support.writing": "Typing…",
  "support.close": "Close support",
  "support.error": "Connection failed. Please try again shortly.",
  "support.faq1": "What is the Master Password?",
  "support.faq2": "Which plans are available?",
  "support.faq3": "How do I create an alias?",
  "support.faq4": "Can I write to unencrypted email addresses?",
};

const es: Dict = {
  "home.nav.plans": "Planes",
  "home.nav.create": "Crear cuenta",
  "home.hero.h1a": "Tu correo no es una valla publicitaria.",
  "home.hero.h1b": "Hazlo ilegible para todos menos para ti.",
  "home.hero.desc":
    "Contratos, justificantes de transferencia, datos fiscales y comunicaciones confidenciales. Cada día el correo estándar viaja en claro. MailCripty protege a empresas y particulares con cifrado de extremo a extremo a prueba de interceptación. Cero rastreo, cero concesiones.",
  "home.hero.cta1": "Crea tu cuenta segura",
  "home.hero.cta2": "Descubre los planes para empresas",
  "home.hero.proof":
    "No se requiere tarjeta de crédito para la prueba · Conforme al RGPD, HIPAA y estándares zero-knowledge",
  "home.problem.title": "El problema: la ilusión de la seguridad por correo",
  "home.problem.desc":
    "Enviar un correo tradicional equivale a mandar una postal: cualquiera en el trayecto (proveedores de red, servidores de terceros, atacantes man-in-the-middle) puede leer su contenido.",
  "home.problem.1t": "Facturas y datos bancarios",
  "home.problem.1d":
    "Presa fácil de los ataques BEC (Business Email Compromise) y del desvío de pagos.",
  "home.problem.2t": "Acuerdos y NDA",
  "home.problem.2d":
    "Propiedad intelectual expuesta en servidores comerciales que indexan los buzones.",
  "home.problem.3t": "Datos personales y documentos",
  "home.problem.3d":
    "NIF, documentos de identidad y recibos archivados indefinidamente y revendidos a data brokers.",
  "home.cmp.title": "Por qué MailCripty: arquitectura de conocimiento cero",
  "home.cmp.col1": "Característica",
  "home.cmp.col2": "Correo tradicional",
  "home.cmp.r1f": "Cifrado de extremo a extremo",
  "home.cmp.r1a": "Raro o parcial (solo TLS en tránsito)",
  "home.cmp.r1b": "Siempre activo (claves en el dispositivo)",
  "home.cmp.r2f": "Acceso del proveedor",
  "home.cmp.r2a": "Lee y analiza los metadatos para perfiles publicitarios",
  "home.cmp.r2b": "Zero-knowledge: ni siquiera nosotros leemos tus datos",
  "home.cmp.r3f": "Rastreo y píxeles espía",
  "home.cmp.r3a": "Integrados para rastrear aperturas e IP",
  "home.cmp.r3b": "Bloqueados de raíz (sin rastreo)",
  "home.cmp.r4f": "Adjuntos sensibles",
  "home.cmp.r4a": "Expuestos en la nube sin cifrar",
  "home.cmp.r4b": "Cifrados antes del envío",
  "home.biz.title": "Para empresas",
  "home.biz.1t": "Protección legal y fiscal",
  "home.biz.1d":
    "Contratos, balances provisionales y nóminas a salvo de infiltraciones y fugas de datos.",
  "home.biz.2t": "Gestión centralizada",
  "home.biz.2d":
    "Consola para el control de accesos del equipo, conservación segura y cumplimiento automático del RGPD.",
  "home.biz.3t": "Dominio personalizado",
  "home.biz.3d":
    "Usa tu dominio corporativo (@tuempresa.com) con la coraza criptográfica de MailCripty.",
  "home.priv.title": "Para particulares",
  "home.priv.1t": "Privacidad sin configuración",
  "home.priv.1d":
    "Sin software complicado ni intercambio manual de claves PGP. Funciona al primer clic desde web y app.",
  "home.priv.2t": "Basta de perfilado",
  "home.priv.2d":
    "Elimina los píxeles de seguimiento de las newsletters e impide que tus hábitos de gasto se conviertan en leads publicitarios.",
  "home.priv.3t": "Archivo seguro",
  "home.priv.3d": "Un espacio protegido para recibos de transferencias, escrituras e informes médicos.",
  "home.net.title": "Protege toda tu red: avisa a clientes y socios",
  "home.net.desc":
    "La seguridad real es de doble sentido: un canal cifrado sirve de poco si la otra parte responde desde un buzón vulnerable.",
  "home.net.1t": "Invita a tus interlocutores",
  "home.net.1d":
    "Envía una invitación directa a colegas, asesores, clientes y proveedores con un clic desde tu panel.",
  "home.net.2t": "Firma cifrada automática",
  "home.net.2d":
    'Añade al pie el distintivo "Esta comunicación está protegida por MailCripty.com — Pásate tú también al correo blindado".',
  "home.net.3t": "Alta inmediata para quien te responde",
  "home.net.3d":
    "Tus contactos pueden leer y responder tus mensajes cifrados al instante creando una cuenta de prueba gratuita en 30 segundos.",
  "home.steps.title": "Cómo funciona en 3 pasos",
  "home.steps.1t": "Escribe",
  "home.steps.1d":
    "Redacta el mensaje y adjunta archivos de cualquier tamaño desde la web app o el cliente dedicado.",
  "home.steps.2t": "Cifra",
  "home.steps.2d":
    "MailCripty cifra localmente en tu dispositivo antes de que los datos toquen la red.",
  "home.steps.3t": "Envía",
  "home.steps.3d":
    "Solo el destinatario posee la clave privada única para descifrar el texto y los adjuntos.",
  "home.cta.title":
    "La confidencialidad no es una opción para unos pocos, es el nuevo estándar de seguridad. Avisa a tus clientes y contactos: prueba",
  "home.cta.b1": "Empieza ahora con MailCripty",
  "home.cta.b2": "Invita a un contacto o proveedor",
  "home.link.whitepaper": "Documentación criptográfica (whitepaper)",
  "home.link.audit": "Auditoría de seguridad",
  "home.link.gdpr": "Cumplimiento del RGPD",
  "home.link.terms": "Términos del servicio",
  "support.title": "Soporte",
  "support.welcome":
    "¡Hola! Soy el asistente de MailCripty. Pregúntame sobre cifrado, planes, alias, app de escritorio o tu cuenta.",
  "support.placeholder": "Escribe tu pregunta…",
  "support.writing": "Escribiendo…",
  "support.close": "Cerrar soporte",
  "support.error": "No se ha podido conectar. Inténtalo de nuevo en unos instantes.",
  "support.faq1": "¿Qué es la Master Password?",
  "support.faq2": "¿Qué planes hay disponibles?",
  "support.faq3": "¿Cómo creo un alias?",
  "support.faq4": "¿Puedo escribir a correos sin cifrar?",
};

const fr: Dict = {
  "home.nav.plans": "Offres",
  "home.nav.create": "Créer un compte",
  "home.hero.h1a": "Votre courrier n'est pas un panneau publicitaire.",
  "home.hero.h1b": "Rendez-le illisible pour tous, sauf pour vous.",
  "home.hero.desc":
    "Contrats, avis de virement, données fiscales et communications confidentielles. Chaque jour, les e-mails standard circulent en clair. MailCripty protège entreprises et particuliers avec un chiffrement de bout en bout à l'épreuve des interceptions. Zéro tracking, zéro compromis.",
  "home.hero.cta1": "Créez votre compte sécurisé",
  "home.hero.cta2": "Découvrir les offres entreprises",
  "home.hero.proof":
    "Aucune carte bancaire requise pour l'essai · Conforme au RGPD, à HIPAA et aux standards zero-knowledge",
  "home.problem.title": "Le problème : l'illusion de la sécurité par e-mail",
  "home.problem.desc":
    "Envoyer un e-mail traditionnel revient à envoyer une carte postale : toute personne sur le trajet (fournisseurs réseau, serveurs tiers, attaquants man-in-the-middle) peut en lire le contenu.",
  "home.problem.1t": "Factures et coordonnées bancaires",
  "home.problem.1d":
    "Proies faciles des attaques BEC (Business Email Compromise) et du détournement de paiements.",
  "home.problem.2t": "Accords et NDA",
  "home.problem.2d":
    "Propriété intellectuelle exposée sur des serveurs commerciaux qui indexent les boîtes mail.",
  "home.problem.3t": "Données personnelles et documents",
  "home.problem.3d":
    "Numéros fiscaux, pièces d'identité et reçus archivés indéfiniment puis revendus aux data brokers.",
  "home.cmp.title": "Pourquoi MailCripty : architecture zero-knowledge",
  "home.cmp.col1": "Caractéristique",
  "home.cmp.col2": "E-mail traditionnel",
  "home.cmp.r1f": "Chiffrement de bout en bout",
  "home.cmp.r1a": "Rare ou partiel (TLS en transit uniquement)",
  "home.cmp.r1b": "Toujours actif (clés sur l'appareil)",
  "home.cmp.r2f": "Accès du fournisseur",
  "home.cmp.r2a": "Lit et analyse les métadonnées pour les profils publicitaires",
  "home.cmp.r2b": "Zero-knowledge : même nous ne lisons pas vos données",
  "home.cmp.r3f": "Tracking et pixels espions",
  "home.cmp.r3a": "Intégrés pour suivre les ouvertures et les IP",
  "home.cmp.r3b": "Bloqués à la racine (aucun tracking)",
  "home.cmp.r4f": "Pièces jointes sensibles",
  "home.cmp.r4a": "Exposées sur un cloud non chiffré",
  "home.cmp.r4b": "Chiffrées avant l'envoi",
  "home.biz.title": "Pour les entreprises",
  "home.biz.1t": "Protection juridique et fiscale",
  "home.biz.1d":
    "Contrats, bilans provisoires et bulletins de paie à l'abri des intrusions et des fuites de données.",
  "home.biz.2t": "Gestion centralisée",
  "home.biz.2d":
    "Console de contrôle des accès de l'équipe, conservation sécurisée et conformité RGPD automatique.",
  "home.biz.3t": "Domaine personnalisé",
  "home.biz.3d":
    "Utilisez votre domaine d'entreprise (@votreentreprise.com) avec la cuirasse cryptographique de MailCripty.",
  "home.priv.title": "Pour les particuliers",
  "home.priv.1t": "Confidentialité sans configuration",
  "home.priv.1d":
    "Aucun logiciel compliqué ni échange manuel de clés PGP. Cela fonctionne dès le premier clic sur le web et l'app.",
  "home.priv.2t": "Stop au profilage",
  "home.priv.2d":
    "Supprime les pixels de suivi des newsletters et empêche vos habitudes de dépense de devenir des leads publicitaires.",
  "home.priv.3t": "Archivage sécurisé",
  "home.priv.3d": "Un espace protégé pour vos reçus de virement, actes et comptes rendus médicaux.",
  "home.net.title": "Protégez tout votre réseau : prévenez clients et partenaires",
  "home.net.desc":
    "La vraie sécurité est à double sens : un canal chiffré sert à peu de chose si l'autre partie répond depuis une boîte vulnérable.",
  "home.net.1t": "Invitez vos interlocuteurs",
  "home.net.1d":
    "Envoyez une invitation directe à vos collègues, comptables, clients et fournisseurs en un clic depuis votre tableau de bord.",
  "home.net.2t": "Signature chiffrée automatique",
  "home.net.2d":
    'Ajoutez en bas de page le badge « Cette communication est protégée par MailCripty.com — Passez vous aussi au courrier blindé ».',
  "home.net.3t": "Onboarding immédiat pour ceux qui répondent",
  "home.net.3d":
    "Vos contacts peuvent lire et répondre à vos messages chiffrés instantanément en créant un compte d'essai gratuit en 30 secondes.",
  "home.steps.title": "Comment ça marche en 3 étapes",
  "home.steps.1t": "Rédigez",
  "home.steps.1d":
    "Composez le message et joignez des fichiers de toute taille depuis l'app web ou le client dédié.",
  "home.steps.2t": "Chiffrez",
  "home.steps.2d":
    "MailCripty chiffre localement sur votre appareil avant que les données n'atteignent le réseau.",
  "home.steps.3t": "Envoyez",
  "home.steps.3d":
    "Seul le destinataire possède la clé privée unique permettant de déchiffrer le texte et les pièces jointes.",
  "home.cta.title":
    "La confidentialité n'est pas une option pour quelques-uns, c'est le nouveau standard de sécurité. Prévenez vos clients et contacts : essayez",
  "home.cta.b1": "Commencez maintenant avec MailCripty",
  "home.cta.b2": "Inviter un contact ou un fournisseur",
  "home.link.whitepaper": "Documentation cryptographique (whitepaper)",
  "home.link.audit": "Audit de sécurité",
  "home.link.gdpr": "Conformité RGPD",
  "home.link.terms": "Conditions de service",
  "support.title": "Assistance",
  "support.welcome":
    "Bonjour ! Je suis l'assistant MailCripty. Posez vos questions sur le chiffrement, les offres, les alias, l'app desktop ou votre compte.",
  "support.placeholder": "Écrivez votre question…",
  "support.writing": "Rédaction…",
  "support.close": "Fermer l'assistance",
  "support.error": "Connexion impossible. Réessayez dans un instant.",
  "support.faq1": "Qu'est-ce que la Master Password ?",
  "support.faq2": "Quelles offres sont disponibles ?",
  "support.faq3": "Comment créer un alias ?",
  "support.faq4": "Puis-je écrire à des adresses non chiffrées ?",
};

const de: Dict = {
  "home.nav.plans": "Tarife",
  "home.nav.create": "Konto erstellen",
  "home.hero.h1a": "Ihre Post ist keine Reklametafel.",
  "home.hero.h1b": "Machen Sie sie für alle unlesbar – außer für Sie.",
  "home.hero.desc":
    "Verträge, Überweisungsbelege, Steuerdaten und vertrauliche Kommunikation. Jeden Tag reisen Standard-E-Mails im Klartext. MailCripty schützt Unternehmen und Privatpersonen mit abhörsicherer Ende-zu-Ende-Verschlüsselung. Kein Tracking, keine Kompromisse.",
  "home.hero.cta1": "Sicheres Konto erstellen",
  "home.hero.cta2": "Tarife für Unternehmen entdecken",
  "home.hero.proof":
    "Keine Kreditkarte für den Test nötig · Konform mit DSGVO, HIPAA und Zero-Knowledge-Standards",
  "home.problem.title": "Das Problem: die Illusion von E-Mail-Sicherheit",
  "home.problem.desc":
    "Eine klassische E-Mail zu senden ist wie eine Postkarte zu verschicken: Jeder auf dem Weg (Netzanbieter, Drittserver, Man-in-the-Middle-Angreifer) kann den Inhalt lesen.",
  "home.problem.1t": "Rechnungen und Bankdaten",
  "home.problem.1d":
    "Leichte Beute für BEC-Angriffe (Business Email Compromise) und Zahlungsumleitung.",
  "home.problem.2t": "Verträge und NDAs",
  "home.problem.2d":
    "Geistiges Eigentum liegt offen auf kommerziellen Servern, die Postfächer indexieren.",
  "home.problem.3t": "Persönliche Daten und Dokumente",
  "home.problem.3d":
    "Steuernummern, Ausweise und Belege werden unbegrenzt gespeichert und an Datenhändler verkauft.",
  "home.cmp.title": "Warum MailCripty: Zero-Knowledge-Architektur",
  "home.cmp.col1": "Merkmal",
  "home.cmp.col2": "Klassische E-Mail",
  "home.cmp.r1f": "Ende-zu-Ende-Verschlüsselung",
  "home.cmp.r1a": "Selten oder teilweise (nur TLS im Transit)",
  "home.cmp.r1b": "Immer aktiv (Schlüssel auf dem Gerät)",
  "home.cmp.r2f": "Zugriff des Anbieters",
  "home.cmp.r2a": "Liest und analysiert Metadaten für Werbeprofile",
  "home.cmp.r2b": "Zero-Knowledge: nicht einmal wir lesen die Daten",
  "home.cmp.r3f": "Tracking & Spionage-Pixel",
  "home.cmp.r3a": "Eingebaut, um Öffnungen und IPs zu verfolgen",
  "home.cmp.r3b": "Von Grund auf blockiert (kein Tracking)",
  "home.cmp.r4f": "Sensible Anhänge",
  "home.cmp.r4a": "Ungeschützt in der unverschlüsselten Cloud",
  "home.cmp.r4b": "Vor dem Versand verschlüsselt",
  "home.biz.title": "Für Unternehmen",
  "home.biz.1t": "Rechtlicher und steuerlicher Schutz",
  "home.biz.1d":
    "Verträge, vorläufige Bilanzen und Gehaltsabrechnungen sicher vor Eindringlingen und Datenlecks.",
  "home.biz.2t": "Zentrale Verwaltung",
  "home.biz.2d":
    "Konsole für Team-Zugriffskontrolle, sichere Aufbewahrung und automatische DSGVO-Konformität.",
  "home.biz.3t": "Eigene Domain",
  "home.biz.3d":
    "Nutzen Sie Ihre Firmendomain (@ihrefirma.com) mit dem Verschlüsselungspanzer von MailCripty.",
  "home.priv.title": "Für Privatpersonen",
  "home.priv.1t": "Privatsphäre ohne Konfiguration",
  "home.priv.1d":
    "Keine komplizierte Software, kein manueller PGP-Schlüsseltausch. Funktioniert ab dem ersten Klick im Web und in der App.",
  "home.priv.2t": "Schluss mit Profiling",
  "home.priv.2d":
    "Entfernt Tracking-Pixel in Newslettern und verhindert, dass Ihre Ausgabengewohnheiten zu Werbe-Leads werden.",
  "home.priv.3t": "Sichere Archivierung",
  "home.priv.3d": "Ein geschützter Ort für Überweisungsbelege, Urkunden und Arztberichte.",
  "home.net.title": "Schützen Sie Ihr ganzes Netzwerk: informieren Sie Kunden und Partner",
  "home.net.desc":
    "Echte Sicherheit ist keine Einbahnstraße: Ein verschlüsselter Kanal nützt wenig, wenn die Gegenseite aus einem verwundbaren Postfach antwortet.",
  "home.net.1t": "Laden Sie Ihre Gesprächspartner ein",
  "home.net.1d":
    "Senden Sie mit einem Klick aus Ihrem Dashboard eine direkte Einladung an Kollegen, Steuerberater, Kunden und Lieferanten.",
  "home.net.2t": "Automatische verschlüsselte Signatur",
  "home.net.2d":
    '„Diese Nachricht ist durch MailCripty.com geschützt – Wechseln auch Sie zur gepanzerten Post" als Badge am Seitenende.',
  "home.net.3t": "Sofortiges Onboarding für Antwortende",
  "home.net.3d":
    "Ihre Kontakte können Ihre verschlüsselten Nachrichten sofort lesen und beantworten, indem sie in 30 Sekunden ein kostenloses Testkonto erstellen.",
  "home.steps.title": "So funktioniert es in 3 Schritten",
  "home.steps.1t": "Schreiben",
  "home.steps.1d":
    "Verfassen Sie die Nachricht und hängen Sie Dateien beliebiger Größe aus der Web-App oder dem Client an.",
  "home.steps.2t": "Verschlüsseln",
  "home.steps.2d":
    "MailCripty verschlüsselt lokal auf Ihrem Gerät, bevor die Daten das Netz berühren.",
  "home.steps.3t": "Senden",
  "home.steps.3d":
    "Nur der Empfänger besitzt den einzigartigen privaten Schlüssel, um Text und Anhänge zu entschlüsseln.",
  "home.cta.title":
    "Vertraulichkeit ist keine Option für wenige, sie ist der neue Sicherheitsstandard. Sagen Sie es Ihren Kunden und Kontakten: testen Sie",
  "home.cta.b1": "Jetzt mit MailCripty starten",
  "home.cta.b2": "Kontakt oder Lieferant einladen",
  "home.link.whitepaper": "Kryptografische Dokumentation (Whitepaper)",
  "home.link.audit": "Sicherheitsaudit",
  "home.link.gdpr": "DSGVO-Konformität",
  "home.link.terms": "Nutzungsbedingungen",
  "support.title": "Support",
  "support.welcome":
    "Hallo! Ich bin der MailCripty-Assistent. Fragen Sie mich zu Verschlüsselung, Tarifen, Aliassen, Desktop-App oder Konto.",
  "support.placeholder": "Schreiben Sie Ihre Frage…",
  "support.writing": "Schreibt…",
  "support.close": "Support schließen",
  "support.error": "Verbindung fehlgeschlagen. Bitte gleich erneut versuchen.",
  "support.faq1": "Was ist die Master Password?",
  "support.faq2": "Welche Tarife gibt es?",
  "support.faq3": "Wie erstelle ich einen Alias?",
  "support.faq4": "Kann ich an unverschlüsselte Adressen schreiben?",
};

const pt: Dict = {
  "home.nav.plans": "Planos",
  "home.nav.create": "Criar conta",
  "home.hero.h1a": "O seu correio não é um outdoor.",
  "home.hero.h1b": "Torne-o ilegível para todos exceto para si.",
  "home.hero.desc":
    "Contratos, comprovativos de transferência, dados fiscais e comunicações confidenciais. Todos os dias os e-mails normais viajam em claro. O MailCripty protege empresas e particulares com cifragem ponta a ponta à prova de interceção. Zero rastreio, zero compromissos.",
  "home.hero.cta1": "Crie a sua conta segura",
  "home.hero.cta2": "Conheça os planos para empresas",
  "home.hero.proof":
    "Sem cartão de crédito para o teste · Conforme com RGPD, HIPAA e padrões zero-knowledge",
  "home.problem.title": "O problema: a ilusão da segurança por e-mail",
  "home.problem.desc":
    "Enviar um e-mail tradicional é como enviar um postal: qualquer pessoa no percurso (operadores de rede, servidores terceiros, atacantes man-in-the-middle) pode ler o conteúdo.",
  "home.problem.1t": "Faturas e dados bancários",
  "home.problem.1d":
    "Presa fácil para ataques BEC (Business Email Compromise) e desvio de pagamentos.",
  "home.problem.2t": "Acordos e NDA",
  "home.problem.2d":
    "Propriedade intelectual exposta em servidores comerciais que indexam as caixas de correio.",
  "home.problem.3t": "Dados pessoais e documentos",
  "home.problem.3d":
    "NIF, cartões de cidadão e recibos arquivados indefinidamente e revendidos a data brokers.",
  "home.cmp.title": "Porquê MailCripty: arquitetura de conhecimento zero",
  "home.cmp.col1": "Característica",
  "home.cmp.col2": "E-mail tradicional",
  "home.cmp.r1f": "Cifragem ponta a ponta",
  "home.cmp.r1a": "Rara ou parcial (apenas TLS em trânsito)",
  "home.cmp.r1b": "Sempre ativa (chaves no dispositivo)",
  "home.cmp.r2f": "Acesso do fornecedor",
  "home.cmp.r2a": "Lê e analisa os metadados para perfis publicitários",
  "home.cmp.r2b": "Zero-knowledge: nem nós lemos os seus dados",
  "home.cmp.r3f": "Rastreio e pixels espiões",
  "home.cmp.r3a": "Integrados para seguir aberturas e IP",
  "home.cmp.r3b": "Bloqueados na raiz (sem rastreio)",
  "home.cmp.r4f": "Anexos sensíveis",
  "home.cmp.r4a": "Expostos na cloud não cifrada",
  "home.cmp.r4b": "Cifrados antes do envio",
  "home.biz.title": "Para empresas",
  "home.biz.1t": "Proteção legal e fiscal",
  "home.biz.1d":
    "Contratos, balanços provisórios e recibos de vencimento a salvo de infiltrações e fugas de dados.",
  "home.biz.2t": "Gestão centralizada",
  "home.biz.2d":
    "Consola para controlo de acessos da equipa, conservação segura e conformidade automática com o RGPD.",
  "home.biz.3t": "Domínio personalizado",
  "home.biz.3d":
    "Use o domínio da sua empresa (@suaempresa.com) com a couraça criptográfica do MailCripty.",
  "home.priv.title": "Para particulares",
  "home.priv.1t": "Privacidade sem configuração",
  "home.priv.1d":
    "Sem software complicado nem troca manual de chaves PGP. Funciona ao primeiro clique na web e na app.",
  "home.priv.2t": "Fim do profiling",
  "home.priv.2d":
    "Elimina os pixels de rastreio nas newsletters e impede que os seus hábitos de consumo se tornem leads publicitários.",
  "home.priv.3t": "Arquivo seguro",
  "home.priv.3d": "Um espaço protegido para comprovativos, escrituras e relatórios médicos.",
  "home.net.title": "Proteja toda a sua rede: avise clientes e parceiros",
  "home.net.desc":
    "A segurança real é de dois sentidos: um canal cifrado serve de pouco se a outra parte responder de uma caixa vulnerável.",
  "home.net.1t": "Convide os seus interlocutores",
  "home.net.1d":
    "Envie um convite direto a colegas, contabilistas, clientes e fornecedores com um clique no seu painel.",
  "home.net.2t": "Assinatura cifrada automática",
  "home.net.2d":
    'Adicione no rodapé o selo "Esta comunicação está protegida pelo MailCripty.com — Passe também para o correio blindado".',
  "home.net.3t": "Adesão imediata para quem responde",
  "home.net.3d":
    "Os seus contactos podem ler e responder às mensagens cifradas de imediato, criando uma conta de teste gratuita em 30 segundos.",
  "home.steps.title": "Como funciona em 3 passos",
  "home.steps.1t": "Escreva",
  "home.steps.1d":
    "Componha a mensagem e anexe ficheiros de qualquer dimensão a partir da web app ou do cliente dedicado.",
  "home.steps.2t": "Cifre",
  "home.steps.2d":
    "O MailCripty cifra localmente no seu dispositivo antes de os dados tocarem na rede.",
  "home.steps.3t": "Envie",
  "home.steps.3d":
    "Só o destinatário possui a chave privada única para decifrar o texto e os anexos.",
  "home.cta.title":
    "A confidencialidade não é uma opção para poucos, é o novo padrão de segurança. Avise os seus clientes e contactos: experimente",
  "home.cta.b1": "Comece já com o MailCripty",
  "home.cta.b2": "Convidar um contacto ou fornecedor",
  "home.link.whitepaper": "Documentação criptográfica (whitepaper)",
  "home.link.audit": "Auditoria de segurança",
  "home.link.gdpr": "Conformidade RGPD",
  "home.link.terms": "Termos de serviço",
  "support.title": "Suporte",
  "support.welcome":
    "Olá! Sou o assistente MailCripty. Pergunte-me sobre cifragem, planos, aliases, app de desktop ou conta.",
  "support.placeholder": "Escreva a sua pergunta…",
  "support.writing": "A escrever…",
  "support.close": "Fechar suporte",
  "support.error": "Ligação falhou. Tente novamente daqui a pouco.",
  "support.faq1": "O que é a Master Password?",
  "support.faq2": "Que planos estão disponíveis?",
  "support.faq3": "Como crio um alias?",
  "support.faq4": "Posso escrever para e-mails não cifrados?",
};

const ru: Dict = {
  "home.nav.plans": "Тарифы",
  "home.nav.create": "Создать аккаунт",
  "home.hero.h1a": "Ваша почта — не рекламный щит.",
  "home.hero.h1b": "Сделайте её нечитаемой для всех, кроме вас.",
  "home.hero.desc":
    "Договоры, платёжные поручения, налоговые данные и конфиденциальная переписка. Каждый день обычные письма передаются в открытом виде. MailCripty защищает компании и частных лиц сквозным шифрованием, устойчивым к перехвату. Никакой слежки, никаких компромиссов.",
  "home.hero.cta1": "Создать защищённый аккаунт",
  "home.hero.cta2": "Тарифы для компаний",
  "home.hero.proof":
    "Для пробного периода карта не нужна · Соответствие GDPR, HIPAA и стандартам zero-knowledge",
  "home.problem.title": "Проблема: иллюзия безопасности электронной почты",
  "home.problem.desc":
    "Отправить обычное письмо — всё равно что послать открытку: любой на пути (сетевые провайдеры, сторонние серверы, атакующие «человек посередине») может прочитать содержимое.",
  "home.problem.1t": "Счета и банковские реквизиты",
  "home.problem.1d":
    "Лёгкая добыча для атак BEC (Business Email Compromise) и подмены платёжных данных.",
  "home.problem.2t": "Соглашения и NDA",
  "home.problem.2d":
    "Интеллектуальная собственность открыта на коммерческих серверах, индексирующих почтовые ящики.",
  "home.problem.3t": "Личные данные и документы",
  "home.problem.3d":
    "Налоговые номера, удостоверения и квитанции хранятся бессрочно и перепродаются брокерам данных.",
  "home.cmp.title": "Почему MailCripty: архитектура нулевого знания",
  "home.cmp.col1": "Характеристика",
  "home.cmp.col2": "Обычная почта",
  "home.cmp.r1f": "Сквозное шифрование",
  "home.cmp.r1a": "Редко или частично (только TLS при передаче)",
  "home.cmp.r1b": "Всегда включено (ключи на устройстве)",
  "home.cmp.r2f": "Доступ провайдера",
  "home.cmp.r2a": "Читает и анализирует метаданные для рекламных профилей",
  "home.cmp.r2b": "Zero-knowledge: даже мы не читаем ваши данные",
  "home.cmp.r3f": "Трекинг и пиксели-шпионы",
  "home.cmp.r3a": "Встроены для отслеживания открытий и IP",
  "home.cmp.r3b": "Блокируются на корню (без трекинга)",
  "home.cmp.r4f": "Конфиденциальные вложения",
  "home.cmp.r4a": "Открыты в незашифрованном облаке",
  "home.cmp.r4b": "Шифруются перед отправкой",
  "home.biz.title": "Для компаний",
  "home.biz.1t": "Юридическая и налоговая защита",
  "home.biz.1d":
    "Договоры, предварительные балансы и расчётные листы защищены от проникновений и утечек.",
  "home.biz.2t": "Централизованное управление",
  "home.biz.2d":
    "Консоль контроля доступа команды, безопасное хранение и автоматическое соответствие GDPR.",
  "home.biz.3t": "Собственный домен",
  "home.biz.3d":
    "Используйте корпоративный домен (@вашакомпания.com) с криптографической бронёй MailCripty.",
  "home.priv.title": "Для частных лиц",
  "home.priv.1t": "Приватность без настройки",
  "home.priv.1d":
    "Никаких сложных программ и ручного обмена ключами PGP. Работает с первого клика в вебе и приложении.",
  "home.priv.2t": "Стоп профилированию",
  "home.priv.2d":
    "Удаляет трекинговые пиксели в рассылках и не даёт вашим привычкам стать рекламными лидами.",
  "home.priv.3t": "Безопасный архив",
  "home.priv.3d": "Защищённое место для квитанций, договоров и медицинских заключений.",
  "home.net.title": "Защитите всю свою сеть: предупредите клиентов и партнёров",
  "home.net.desc":
    "Настоящая безопасность двусторонняя: зашифрованный канал бесполезен, если собеседник отвечает из уязвимого ящика.",
  "home.net.1t": "Пригласите собеседников",
  "home.net.1d":
    "Отправьте прямое приглашение коллегам, бухгалтерам, клиентам и поставщикам одним кликом из панели.",
  "home.net.2t": "Автоматическая зашифрованная подпись",
  "home.net.2d":
    'Добавьте внизу письма значок «Это сообщение защищено MailCripty.com — переходите и вы на бронированную почту».',
  "home.net.3t": "Мгновенный старт для отвечающих",
  "home.net.3d":
    "Ваши контакты смогут читать и отвечать на зашифрованные сообщения сразу, создав бесплатный пробный аккаунт за 30 секунд.",
  "home.steps.title": "Как это работает в 3 шага",
  "home.steps.1t": "Пишите",
  "home.steps.1d":
    "Составьте сообщение и приложите файлы любого размера из веб-приложения или клиента.",
  "home.steps.2t": "Шифруйте",
  "home.steps.2d":
    "MailCripty шифрует локально на вашем устройстве до того, как данные попадут в сеть.",
  "home.steps.3t": "Отправляйте",
  "home.steps.3d":
    "Только получатель владеет уникальным приватным ключом для расшифровки текста и вложений.",
  "home.cta.title":
    "Конфиденциальность — не привилегия немногих, это новый стандарт безопасности. Скажите клиентам и контактам: попробуйте",
  "home.cta.b1": "Начать с MailCripty",
  "home.cta.b2": "Пригласить контакт или поставщика",
  "home.link.whitepaper": "Криптографическая документация (whitepaper)",
  "home.link.audit": "Аудит безопасности",
  "home.link.gdpr": "Соответствие GDPR",
  "home.link.terms": "Условия обслуживания",
  "support.title": "Поддержка",
  "support.welcome":
    "Привет! Я ассистент MailCripty. Спросите о шифровании, тарифах, алиасах, десктоп-приложении или аккаунте.",
  "support.placeholder": "Напишите свой вопрос…",
  "support.writing": "Печатает…",
  "support.close": "Закрыть поддержку",
  "support.error": "Не удалось соединиться. Повторите попытку позже.",
  "support.faq1": "Что такое Master Password?",
  "support.faq2": "Какие тарифы доступны?",
  "support.faq3": "Как создать алиас?",
  "support.faq4": "Можно ли писать на незашифрованные адреса?",
};

const zh: Dict = {
  "home.nav.plans": "套餐",
  "home.nav.create": "创建账户",
  "home.hero.h1a": "你的邮件不是广告牌。",
  "home.hero.h1b": "让除你之外的任何人都无法读取。",
  "home.hero.desc":
    "合同、汇款凭证、税务数据和机密通信。标准电子邮件每天都以明文传输。MailCripty 以防截获的端到端加密保护企业与个人。零跟踪，零妥协。",
  "home.hero.cta1": "创建你的安全账户",
  "home.hero.cta2": "了解企业套餐",
  "home.hero.proof": "试用无需信用卡 · 符合 GDPR、HIPAA 及零知识标准",
  "home.problem.title": "问题：电子邮件安全的假象",
  "home.problem.desc":
    "发送传统邮件就像寄一张明信片：途中的任何一方（网络提供商、第三方服务器、中间人攻击者）都能读取内容。",
  "home.problem.1t": "发票与银行账号",
  "home.problem.1d": "极易成为 BEC（商业邮件诈骗）攻击和付款劫持的目标。",
  "home.problem.2t": "协议与保密协议",
  "home.problem.2d": "知识产权暴露在索引邮箱的商业服务器上。",
  "home.problem.3t": "个人数据与文件",
  "home.problem.3d": "税号、身份证件和收据被无限期存储并转售给数据经纪商。",
  "home.cmp.title": "为什么选择 MailCripty：零知识架构",
  "home.cmp.col1": "特性",
  "home.cmp.col2": "传统邮件",
  "home.cmp.r1f": "端到端加密",
  "home.cmp.r1a": "少见或部分（仅传输层 TLS）",
  "home.cmp.r1b": "始终开启（密钥在你的设备上）",
  "home.cmp.r2f": "服务商访问",
  "home.cmp.r2a": "读取并分析元数据用于广告画像",
  "home.cmp.r2b": "零知识：连我们也无法读取",
  "home.cmp.r3f": "跟踪与间谍像素",
  "home.cmp.r3a": "内置用于追踪打开与 IP",
  "home.cmp.r3b": "从根源屏蔽（无跟踪）",
  "home.cmp.r4f": "敏感附件",
  "home.cmp.r4a": "暴露在未加密的云端",
  "home.cmp.r4b": "发送前即加密",
  "home.biz.title": "面向企业",
  "home.biz.1t": "法律与税务保护",
  "home.biz.1d": "合同、临时报表和工资单免受入侵与数据泄露。",
  "home.biz.2t": "集中管理",
  "home.biz.2d": "团队访问控制台、安全保存和自动 GDPR 合规。",
  "home.biz.3t": "自定义域名",
  "home.biz.3d": "使用你的企业域名（@yourcompany.com）搭配 MailCripty 的加密护甲。",
  "home.priv.title": "面向个人",
  "home.priv.1t": "免配置的隐私",
  "home.priv.1d": "无需复杂软件或手动交换 PGP 密钥。网页与应用首次点击即可使用。",
  "home.priv.2t": "终止画像分析",
  "home.priv.2d": "清除邮件通讯中的跟踪像素，避免你的消费习惯变成广告线索。",
  "home.priv.3t": "安全归档",
  "home.priv.3d": "为汇款凭证、契约和体检报告提供受保护的空间。",
  "home.net.title": "保护你的整个网络：提醒客户与合作伙伴",
  "home.net.desc": "真正的安全是双向的：如果对方从脆弱的邮箱回复，加密通道也无济于事。",
  "home.net.1t": "邀请你的联系人",
  "home.net.1d": "在控制台一键向同事、会计、客户和供应商发送直接邀请。",
  "home.net.2t": "自动加密签名",
  "home.net.2d": "在页脚添加徽章“本通信由 MailCripty.com 保护——你也来使用装甲邮件吧”。",
  "home.net.3t": "回复者即时上手",
  "home.net.3d": "你的联系人只需 30 秒创建免费试用账户，即可立即阅读并回复加密消息。",
  "home.steps.title": "三步操作流程",
  "home.steps.1t": "撰写",
  "home.steps.1d": "在网页应用或专用客户端撰写消息并附加任意大小的文件。",
  "home.steps.2t": "加密",
  "home.steps.2d": "数据接触网络之前，MailCripty 已在你的设备本地完成加密。",
  "home.steps.3t": "发送",
  "home.steps.3d": "只有收件人拥有唯一的私钥来解密正文和附件。",
  "home.cta.title": "保密不是少数人的选项，而是新的安全标准。告诉你的客户和联系人：试试",
  "home.cta.b1": "立即开始使用 MailCripty",
  "home.cta.b2": "邀请联系人或供应商",
  "home.link.whitepaper": "加密技术文档（白皮书）",
  "home.link.audit": "安全审计",
  "home.link.gdpr": "GDPR 合规",
  "home.link.terms": "服务条款",
  "support.title": "支持",
  "support.welcome": "你好！我是 MailCripty 助手。可以询问加密、套餐、别名、桌面应用或账户问题。",
  "support.placeholder": "输入你的问题…",
  "support.writing": "正在输入…",
  "support.close": "关闭支持",
  "support.error": "连接失败，请稍后再试。",
  "support.faq1": "什么是主密码（Master Password）？",
  "support.faq2": "有哪些套餐？",
  "support.faq3": "如何创建别名？",
  "support.faq4": "可以给未加密的邮箱写信吗？",
};

const hi: Dict = {
  "home.nav.plans": "योजनाएँ",
  "home.nav.create": "खाता बनाएँ",
  "home.hero.h1a": "आपका मेल कोई विज्ञापन बोर्ड नहीं है।",
  "home.hero.h1b": "इसे आपके सिवा सबके लिए अपठनीय बनाइए।",
  "home.hero.desc":
    "अनुबंध, भुगतान रसीदें, कर संबंधी डेटा और गोपनीय संचार। रोज़ाना सामान्य ईमेल सादे रूप में यात्रा करते हैं। MailCripty कंपनियों और व्यक्तियों को इंटरसेप्शन-प्रूफ एंड-टू-एंड एन्क्रिप्शन से सुरक्षित रखता है। ज़ीरो ट्रैकिंग, कोई समझौता नहीं।",
  "home.hero.cta1": "अपना सुरक्षित खाता बनाएँ",
  "home.hero.cta2": "व्यवसाय योजनाएँ देखें",
  "home.hero.proof":
    "ट्रायल के लिए क्रेडिट कार्ड ज़रूरी नहीं · GDPR, HIPAA और ज़ीरो-नॉलेज मानकों के अनुरूप",
  "home.problem.title": "समस्या: ईमेल सुरक्षा का भ्रम",
  "home.problem.desc":
    "पारंपरिक ईमेल भेजना पोस्टकार्ड भेजने जैसा है: रास्ते में मौजूद कोई भी (नेटवर्क प्रदाता, थर्ड-पार्टी सर्वर, मैन-इन-द-मिडल हमलावर) उसकी सामग्री पढ़ सकता है।",
  "home.problem.1t": "चालान और बैंक विवरण",
  "home.problem.1d": "BEC (बिज़नेस ईमेल कॉम्प्रोमाइज़) हमलों और भुगतान मोड़ने का आसान शिकार।",
  "home.problem.2t": "समझौते और NDA",
  "home.problem.2d": "बौद्धिक संपदा उन वाणिज्यिक सर्वरों पर खुली रहती है जो मेलबॉक्स इंडेक्स करते हैं।",
  "home.problem.3t": "व्यक्तिगत डेटा और दस्तावेज़",
  "home.problem.3d":
    "कर संख्या, पहचान पत्र और रसीदें अनिश्चित काल तक संग्रहित होकर डेटा ब्रोकरों को बेची जाती हैं।",
  "home.cmp.title": "MailCripty क्यों: ज़ीरो-नॉलेज आर्किटेक्चर",
  "home.cmp.col1": "विशेषता",
  "home.cmp.col2": "पारंपरिक ईमेल",
  "home.cmp.r1f": "एंड-टू-एंड एन्क्रिप्शन",
  "home.cmp.r1a": "दुर्लभ या आंशिक (केवल ट्रांज़िट में TLS)",
  "home.cmp.r1b": "हमेशा सक्रिय (कुंजियाँ आपके डिवाइस पर)",
  "home.cmp.r2f": "प्रदाता की पहुँच",
  "home.cmp.r2a": "विज्ञापन प्रोफ़ाइल के लिए मेटाडेटा पढ़ता और विश्लेषण करता है",
  "home.cmp.r2b": "ज़ीरो-नॉलेज: हम भी आपका डेटा नहीं पढ़ते",
  "home.cmp.r3f": "ट्रैकिंग और जासूस पिक्सेल",
  "home.cmp.r3a": "ओपन और IP ट्रैक करने के लिए अंतर्निहित",
  "home.cmp.r3b": "जड़ से अवरुद्ध (कोई ट्रैकिंग नहीं)",
  "home.cmp.r4f": "संवेदनशील अटैचमेंट",
  "home.cmp.r4a": "बिना एन्क्रिप्शन वाले क्लाउड पर उजागर",
  "home.cmp.r4b": "भेजने से पहले एन्क्रिप्टेड",
  "home.biz.title": "व्यवसायों के लिए",
  "home.biz.1t": "कानूनी और कर सुरक्षा",
  "home.biz.1d": "अनुबंध, अस्थायी बैलेंस शीट और वेतन पर्चियाँ घुसपैठ और डेटा लीक से सुरक्षित।",
  "home.biz.2t": "केंद्रीकृत प्रबंधन",
  "home.biz.2d": "टीम एक्सेस नियंत्रण कंसोल, सुरक्षित संरक्षण और स्वचालित GDPR अनुपालन।",
  "home.biz.3t": "कस्टम डोमेन",
  "home.biz.3d": "अपने कंपनी डोमेन (@yourcompany.com) को MailCripty के एन्क्रिप्शन कवच के साथ उपयोग करें।",
  "home.priv.title": "व्यक्तियों के लिए",
  "home.priv.1t": "बिना कॉन्फ़िगरेशन की गोपनीयता",
  "home.priv.1d":
    "कोई जटिल सॉफ़्टवेयर या मैनुअल PGP कुंजी आदान-प्रदान नहीं। वेब और ऐप पर पहले क्लिक से काम करता है।",
  "home.priv.2t": "प्रोफ़ाइलिंग पर रोक",
  "home.priv.2d":
    "न्यूज़लेटर के ट्रैकिंग पिक्सेल हटाता है और आपकी खर्च आदतों को विज्ञापन लीड बनने से रोकता है।",
  "home.priv.3t": "सुरक्षित संग्रह",
  "home.priv.3d": "भुगतान रसीदों, दस्तावेज़ों और मेडिकल रिपोर्ट के लिए सुरक्षित स्थान।",
  "home.net.title": "अपने पूरे नेटवर्क की रक्षा करें: ग्राहकों और साझेदारों को सूचित करें",
  "home.net.desc":
    "असली सुरक्षा दोतरफा होती है: यदि दूसरा पक्ष असुरक्षित मेलबॉक्स से उत्तर देता है तो एन्क्रिप्टेड चैनल का लाभ सीमित है।",
  "home.net.1t": "अपने संपर्कों को आमंत्रित करें",
  "home.net.1d":
    "अपने डैशबोर्ड से एक क्लिक में सहकर्मियों, लेखाकारों, ग्राहकों और आपूर्तिकर्ताओं को सीधा निमंत्रण भेजें।",
  "home.net.2t": "स्वचालित एन्क्रिप्टेड हस्ताक्षर",
  "home.net.2d":
    'नीचे यह बैज जोड़ें: "यह संचार MailCripty.com द्वारा सुरक्षित है — आप भी सुरक्षित मेल अपनाइए"।',
  "home.net.3t": "उत्तर देने वालों के लिए तुरंत ऑनबोर्डिंग",
  "home.net.3d":
    "आपके संपर्क 30 सेकंड में मुफ़्त ट्रायल खाता बनाकर आपके एन्क्रिप्टेड संदेश तुरंत पढ़ और उत्तर दे सकते हैं।",
  "home.steps.title": "3 चरणों में यह कैसे काम करता है",
  "home.steps.1t": "लिखें",
  "home.steps.1d": "वेब ऐप या समर्पित क्लाइंट से संदेश लिखें और किसी भी आकार की फ़ाइल संलग्न करें।",
  "home.steps.2t": "एन्क्रिप्ट करें",
  "home.steps.2d": "डेटा नेटवर्क तक पहुँचने से पहले ही MailCripty आपके डिवाइस पर एन्क्रिप्ट कर देता है।",
  "home.steps.3t": "भेजें",
  "home.steps.3d": "केवल प्राप्तकर्ता के पास टेक्स्ट और अटैचमेंट खोलने की विशिष्ट निजी कुंजी होती है।",
  "home.cta.title":
    "गोपनीयता कुछ लोगों का विकल्प नहीं, यह सुरक्षा का नया मानक है। अपने ग्राहकों और संपर्कों को बताइए: आज़माएँ",
  "home.cta.b1": "MailCripty के साथ अभी शुरू करें",
  "home.cta.b2": "किसी संपर्क या आपूर्तिकर्ता को आमंत्रित करें",
  "home.link.whitepaper": "क्रिप्टोग्राफ़िक दस्तावेज़ (व्हाइटपेपर)",
  "home.link.audit": "सुरक्षा ऑडिट",
  "home.link.gdpr": "GDPR अनुपालन",
  "home.link.terms": "सेवा की शर्तें",
  "support.title": "सहायता",
  "support.welcome":
    "नमस्ते! मैं MailCripty सहायक हूँ। एन्क्रिप्शन, योजनाओं, उपनामों, डेस्कटॉप ऐप या खाते के बारे में पूछें।",
  "support.placeholder": "अपना प्रश्न लिखें…",
  "support.writing": "लिख रहा हूँ…",
  "support.close": "सहायता बंद करें",
  "support.error": "कनेक्शन विफल। थोड़ी देर बाद पुनः प्रयास करें।",
  "support.faq1": "मास्टर पासवर्ड क्या है?",
  "support.faq2": "कौन-सी योजनाएँ उपलब्ध हैं?",
  "support.faq3": "उपनाम कैसे बनाएँ?",
  "support.faq4": "क्या मैं बिना एन्क्रिप्टेड ईमेल को लिख सकता हूँ?",
};

const bn: Dict = {
  "home.nav.plans": "প্ল্যান",
  "home.nav.create": "অ্যাকাউন্ট তৈরি করুন",
  "home.hero.h1a": "আপনার মেইল কোনো বিলবোর্ড নয়।",
  "home.hero.h1b": "আপনি ছাড়া আর কারও কাছে একে অপাঠ্য করে তুলুন।",
  "home.hero.desc":
    "চুক্তি, লেনদেনের রসিদ, কর সংক্রান্ত তথ্য ও গোপনীয় যোগাযোগ। প্রতিদিন সাধারণ ইমেইল খোলা অবস্থায় চলাচল করে। MailCripty প্রতিষ্ঠান ও ব্যক্তিকে ইন্টারসেপশন-প্রুফ এন্ড-টু-এন্ড এনক্রিপশনে সুরক্ষা দেয়। শূন্য ট্র্যাকিং, কোনো আপস নয়।",
  "home.hero.cta1": "আপনার নিরাপদ অ্যাকাউন্ট তৈরি করুন",
  "home.hero.cta2": "ব্যবসার প্ল্যান দেখুন",
  "home.hero.proof": "ট্রায়ালের জন্য ক্রেডিট কার্ড লাগে না · GDPR, HIPAA ও জিরো-নলেজ মান অনুসারী",
  "home.problem.title": "সমস্যা: ইমেইল নিরাপত্তার বিভ্রম",
  "home.problem.desc":
    "প্রচলিত ইমেইল পাঠানো মানে পোস্টকার্ড পাঠানো: পথে থাকা যে কেউ (নেটওয়ার্ক সরবরাহকারী, তৃতীয় পক্ষের সার্ভার, ম্যান-ইন-দ্য-মিডল আক্রমণকারী) এর বিষয়বস্তু পড়তে পারে।",
  "home.problem.1t": "চালান ও ব্যাংক তথ্য",
  "home.problem.1d": "BEC (বিজনেস ইমেইল কম্প্রোমাইজ) আক্রমণ ও পেমেন্ট সরানোর সহজ শিকার।",
  "home.problem.2t": "চুক্তি ও NDA",
  "home.problem.2d": "মেইলবক্স ইনডেক্স করা বাণিজ্যিক সার্ভারে মেধাস্বত্ব উন্মুক্ত থাকে।",
  "home.problem.3t": "ব্যক্তিগত তথ্য ও নথি",
  "home.problem.3d":
    "কর নম্বর, পরিচয়পত্র ও রসিদ অনির্দিষ্টকাল সংরক্ষিত হয়ে ডেটা ব্রোকারদের কাছে বিক্রি হয়।",
  "home.cmp.title": "কেন MailCripty: জিরো-নলেজ আর্কিটেকচার",
  "home.cmp.col1": "বৈশিষ্ট্য",
  "home.cmp.col2": "প্রচলিত ইমেইল",
  "home.cmp.r1f": "এন্ড-টু-এন্ড এনক্রিপশন",
  "home.cmp.r1a": "বিরল বা আংশিক (শুধু ট্রানজিটে TLS)",
  "home.cmp.r1b": "সবসময় সক্রিয় (কী আপনার ডিভাইসে)",
  "home.cmp.r2f": "সরবরাহকারীর প্রবেশাধিকার",
  "home.cmp.r2a": "বিজ্ঞাপন প্রোফাইলের জন্য মেটাডেটা পড়ে ও বিশ্লেষণ করে",
  "home.cmp.r2b": "জিরো-নলেজ: আমরাও আপনার তথ্য পড়ি না",
  "home.cmp.r3f": "ট্র্যাকিং ও স্পাই পিক্সেল",
  "home.cmp.r3a": "ওপেন ও IP ট্র্যাক করতে অন্তর্ভুক্ত",
  "home.cmp.r3b": "গোড়া থেকেই বন্ধ (কোনো ট্র্যাকিং নেই)",
  "home.cmp.r4f": "সংবেদনশীল সংযুক্তি",
  "home.cmp.r4a": "এনক্রিপশনহীন ক্লাউডে উন্মুক্ত",
  "home.cmp.r4b": "পাঠানোর আগেই এনক্রিপ্টেড",
  "home.biz.title": "ব্যবসার জন্য",
  "home.biz.1t": "আইনি ও কর সুরক্ষা",
  "home.biz.1d": "চুক্তি, সাময়িক ব্যালান্স শিট ও বেতন স্লিপ অনুপ্রবেশ ও ডেটা লিক থেকে নিরাপদ।",
  "home.biz.2t": "কেন্দ্রীভূত ব্যবস্থাপনা",
  "home.biz.2d": "টিম অ্যাক্সেস নিয়ন্ত্রণ কনসোল, নিরাপদ সংরক্ষণ ও স্বয়ংক্রিয় GDPR সম্মতি।",
  "home.biz.3t": "কাস্টম ডোমেইন",
  "home.biz.3d": "MailCripty-র এনক্রিপশন বর্ম সহ আপনার প্রতিষ্ঠানের ডোমেইন (@yourcompany.com) ব্যবহার করুন।",
  "home.priv.title": "ব্যক্তিদের জন্য",
  "home.priv.1t": "কনফিগারেশন ছাড়াই গোপনীয়তা",
  "home.priv.1d":
    "জটিল সফটওয়্যার বা হাতে PGP কী বিনিময়ের দরকার নেই। ওয়েব ও অ্যাপে প্রথম ক্লিকেই কাজ করে।",
  "home.priv.2t": "প্রোফাইলিং বন্ধ",
  "home.priv.2d":
    "নিউজলেটারের ট্র্যাকিং পিক্সেল মুছে দেয় এবং আপনার খরচের অভ্যাসকে বিজ্ঞাপনের লিড হতে দেয় না।",
  "home.priv.3t": "নিরাপদ সংরক্ষণাগার",
  "home.priv.3d": "লেনদেনের রসিদ, দলিল ও মেডিকেল রিপোর্টের জন্য সুরক্ষিত জায়গা।",
  "home.net.title": "আপনার পুরো নেটওয়ার্ক সুরক্ষিত করুন: গ্রাহক ও অংশীদারদের জানান",
  "home.net.desc":
    "প্রকৃত নিরাপত্তা দ্বিমুখী: অপর পক্ষ দুর্বল মেইলবক্স থেকে উত্তর দিলে এনক্রিপ্টেড চ্যানেলের সুফল সীমিত।",
  "home.net.1t": "আপনার যোগাযোগকারীদের আমন্ত্রণ জানান",
  "home.net.1d":
    "ড্যাশবোর্ড থেকে এক ক্লিকে সহকর্মী, হিসাবরক্ষক, গ্রাহক ও সরবরাহকারীদের সরাসরি আমন্ত্রণ পাঠান।",
  "home.net.2t": "স্বয়ংক্রিয় এনক্রিপ্টেড স্বাক্ষর",
  "home.net.2d":
    '"এই যোগাযোগ MailCripty.com দ্বারা সুরক্ষিত — আপনিও সুরক্ষিত মেইলে আসুন" ব্যাজটি নিচে যুক্ত করুন।',
  "home.net.3t": "উত্তরদাতাদের তাৎক্ষণিক অনবোর্ডিং",
  "home.net.3d":
    "আপনার পরিচিতরা ৩০ সেকেন্ডে বিনামূল্যে ট্রায়াল অ্যাকাউন্ট খুলে সঙ্গে সঙ্গে এনক্রিপ্টেড বার্তা পড়তে ও উত্তর দিতে পারেন।",
  "home.steps.title": "৩ ধাপে যেভাবে কাজ করে",
  "home.steps.1t": "লিখুন",
  "home.steps.1d": "ওয়েব অ্যাপ বা ডেডিকেটেড ক্লায়েন্ট থেকে বার্তা লিখুন ও যেকোনো আকারের ফাইল যুক্ত করুন।",
  "home.steps.2t": "এনক্রিপ্ট করুন",
  "home.steps.2d": "ডেটা নেটওয়ার্কে পৌঁছানোর আগেই MailCripty আপনার ডিভাইসে এনক্রিপ্ট করে।",
  "home.steps.3t": "পাঠান",
  "home.steps.3d": "কেবল প্রাপকের কাছেই লেখা ও সংযুক্তি খোলার অনন্য ব্যক্তিগত কী থাকে।",
  "home.cta.title":
    "গোপনীয়তা অল্প কিছু মানুষের বিকল্প নয়, এটি নিরাপত্তার নতুন মান। আপনার গ্রাহক ও পরিচিতদের জানান: ব্যবহার করে দেখুন",
  "home.cta.b1": "এখনই MailCripty দিয়ে শুরু করুন",
  "home.cta.b2": "একজন পরিচিত বা সরবরাহকারীকে আমন্ত্রণ জানান",
  "home.link.whitepaper": "ক্রিপ্টোগ্রাফিক ডকুমেন্টেশন (হোয়াইটপেপার)",
  "home.link.audit": "নিরাপত্তা অডিট",
  "home.link.gdpr": "GDPR সম্মতি",
  "home.link.terms": "পরিষেবার শর্তাবলি",
  "support.title": "সহায়তা",
  "support.welcome":
    "হ্যালো! আমি MailCripty সহকারী। এনক্রিপশন, প্ল্যান, অ্যালিয়াস, ডেস্কটপ অ্যাপ বা অ্যাকাউন্ট নিয়ে জিজ্ঞাসা করুন।",
  "support.placeholder": "আপনার প্রশ্ন লিখুন…",
  "support.writing": "লিখছি…",
  "support.close": "সহায়তা বন্ধ করুন",
  "support.error": "সংযোগ ব্যর্থ। কিছুক্ষণ পর আবার চেষ্টা করুন।",
  "support.faq1": "মাস্টার পাসওয়ার্ড কী?",
  "support.faq2": "কোন কোন প্ল্যান আছে?",
  "support.faq3": "কীভাবে অ্যালিয়াস তৈরি করব?",
  "support.faq4": "এনক্রিপশনহীন ইমেইলে কি লিখতে পারি?",
};

export const HOME_DICTS: Record<string, Dict> = {
  en,
  "en-US": en,
  it,
  es,
  fr,
  de,
  pt,
  ru,
  zh,
  hi,
  bn,
};
