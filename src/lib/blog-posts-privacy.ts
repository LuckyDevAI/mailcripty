import type { BlogPost } from "./blog-posts";
import cryptographicReview from "@/assets/blog-cryptographic-review.webp.asset.json";
import securityKey from "@/assets/blog-security-key.webp.asset.json";

export const PRIVACY_POST_EN: BlogPost = {
  slug: "email-privacy-for-high-net-worth-individuals-a-2026-guide",
  lang: "en",
  alternate: "privacy-email-grandi-patrimoni-guida-2026",
  author: "Luca Algeri",
  title: "Email Privacy for High Net Worth Individuals: A 2026 Guide",
  description: "A practical guide to protecting sensitive financial correspondence in 2026: zero-knowledge encryption, metadata, cryptographic transparency, jurisdiction, family office governance and safe recovery.",
  date: "2026-11-10",
  dateLabel: "November 10, 2026",
  readMinutes: 11,
  takeaways: [
    "Choose encryption whose keys remain under your control, rather than relying on a provider's reputation alone.",
    "Separate encrypted content from metadata: encryption does not automatically hide who communicates with whom.",
    "Check source code and independent audit reports; published code is not proof that a service has been audited.",
    "Combine device protection, multi-factor authentication and an offline Recovery Kit.",
    "Plan family office continuity without assuming an administrator can recover a user's Master Password.",
  ],
  sections: [
    {
      id: "zero-knowledge",
      title: "How does zero-knowledge architecture protect financial correspondence?",
      blocks: [
        { type: "p", text: "Protecting email privacy for high net worth individuals starts with checking the technical architecture, not simply choosing a well-known brand. Tax records, contracts, investment instructions and personal correspondence reveal both assets and relationships. Ask who can decrypt the content, where the keys are generated and what remains visible during delivery." },
        { type: "p", text: "With client-side end-to-end encryption, content is encrypted on the sender's device and decrypted by the authorized recipient. A zero-knowledge design prevents the provider from reading the content protected by this scheme because it does not have the required decryption keys. TLS, by contrast, protects the connection but does not by itself prevent a mail service from reading messages on its servers." },
        { type: "p", text: "The distinction matters when evaluating MailCripty: encrypted internal messages and protected external sharing are different from ordinary incoming internet mail. An external message sent without end-to-end encryption is processed by the receiving infrastructure before being encrypted for storage in the recipient's vault. Encrypting it after receipt does not retroactively make its journey end-to-end encrypted. Explicit unencrypted sending is also a separate option requiring confirmation." },
        { type: "p", text: "This guide examines the practical criteria for selecting a service and organizing a family office's communications. Encryption reduces exposure, but no service provides absolute privacy: compromised devices, recipients, metadata and legal obligations remain part of the threat model. Match the channel to the sensitivity of each document instead of treating every email as equally protected." },
      ],
    },
    {
      id: "metadata",
      title: "Which metadata remains visible even when the message is encrypted?",
      blocks: [
        { type: "p", text: "Encryption of the message body does not necessarily hide sender and recipient addresses, delivery times, message sizes, IP addresses or subject lines. What is visible depends on the protocol and implementation. Standard email needs routing information, so a claim of encrypted content must not be confused with a claim of anonymous communication." },
        { type: "p", text: "For a family office, a pattern of messages to a private bank, tax adviser or asset broker can reveal relationships without revealing the content. Attackers may use these clues to craft convincing spear-phishing messages, impersonate a trusted adviser or time fraudulent payment instructions to coincide with expected transactions." },
        { type: "p", text: "Ask the provider which headers are encrypted, what delivery and access logs are retained, for how long, and which third parties process them. Avoid putting account numbers, transaction amounts or sensitive legal details in subject lines. Use role-specific aliases to reduce unnecessary exposure of the primary address, but remember that aliases are not an anonymity system." },
        { type: "p", text: "Tracking pixels and remote images can also disclose when a message is opened. MailCripty blocks remote images initially and lets you authorize them for a specific sender. Review those permissions regularly; a familiar-looking display name alone is not proof of the sender's identity." },
      ],
    },
    {
      id: "business-model",
      title: "Does paying for email guarantee that your data stays private?",
      blocks: [
        { type: "p", text: "No. A subscription can align a provider's incentives with its users, but price alone does not prove zero-knowledge encryption or the absence of tracking. Free services have different business models, and it is inaccurate to assume that all of them sell inbox contents or scan financial documents for advertising. Evaluate the actual privacy policy and technical controls." },
        { type: "p", text: "Traditional services may process messages to support search, spam detection and other features when their infrastructure can access the content. A zero-knowledge service limits access to the content covered by its encryption design. Compare these boundaries directly, including external mail handling, diagnostics, abuse prevention and metadata retention." },
        { type: "table", head: ["Criterion", "Provider-managed encryption", "Client-side zero-knowledge encryption"], rows: [
          ["Key control", "Provider manages keys used on its servers", "User controls keys for protected content"],
          ["Content access", "Provider may be able to decrypt stored messages", "Provider cannot read content protected by this scheme"],
          ["Metadata", "Depends on protocol and retention policy", "Still requires a separate assessment"],
          ["Legal requests", "Readable content may be available", "Ciphertext and available metadata may still be disclosed"],
          ["Compromised device", "Can expose readable messages", "Can also expose messages after decryption"],
        ] },
        { type: "p", text: "MailCripty offers a 30-day free trial with 500 MB and a payment card required at the start. A reminder is sent on day 20; Pro starts after the trial unless cancelled. Review the current plans and terms before moving a long-term archive, and test the service with non-sensitive messages first." },
      ],
    },
    {
      id: "cryptographic-transparency",
      title: "What should you verify in the cryptographic module?",
      blocks: [
        { type: "p", text: "A public cryptographic module lets specialists inspect how keys are created, used and protected. MailCripty documents AES-256-GCM for content encryption, RSA-OAEP 2048 for wrapping encryption keys and PBKDF2 with 250,000 iterations for Master Password key derivation. The implementation and its parameters matter as much as the algorithm names." },
        { type: "image", src: cryptographicReview.url, alt: "A magnifying glass examining a technical schematic, illustrating cryptographic code review." },
        { type: "p", text: "Check random number generation, nonce handling, key storage, authenticated encryption and recovery flows. Ask whether an independent security assessment covers the current implementation, who performed it and whether its findings and remediation are public. Open-source availability is not equivalent to an independent audit, and an audit is not a guarantee that there are no vulnerabilities." },
        { type: "p", text: "Prefer established cryptographic standards and maintained implementations over proprietary algorithms. Have a qualified specialist review the design against your threat model, including browser extensions, software updates, dependencies and endpoint compromise. A transparent vulnerability reporting process is another useful sign of operational maturity." },
      ],
    },
    {
      id: "jurisdiction",
      title: "How do jurisdiction and GDPR affect email privacy?",
      blocks: [
        { type: "p", text: "Review the provider's legal establishment, hosting locations, subprocessors and international transfers. The GDPR provides a framework for protecting personal data, but it does not exempt anyone from lawful requests, nor does it certify that a service is secure simply because it operates in Europe." },
        { type: "p", text: "A provider that lacks the keys cannot hand over readable content it cannot decrypt. However, it may still be required to disclose stored ciphertext, account information, payment records or available metadata. Legal obligations may also concern future logging. Zero-knowledge architecture reduces one avenue of access; it does not create immunity from investigation or lawful disclosure." },
        { type: "p", text: "For a family office, assess data processing agreements, retention periods, deletion procedures and breach notification alongside encryption. Ask legal counsel to evaluate requirements in the relevant jurisdictions. Do not treat encrypted email as a way to avoid record-keeping duties or other legal responsibilities." },
      ],
    },
    {
      id: "family-office",
      title: "Which administrative controls does a family office need?",
      blocks: [
        { type: "p", text: "A family office needs ownership of its domain, controlled onboarding and offboarding, clear permissions and a plan for business continuity. Staff should not manage critical correspondence through unrelated personal accounts. Separate roles and addresses for finance, administration and suppliers, and document who is authorized to act on payment instructions." },
        { type: "p", text: "MailCripty's organization tools support company domains and member management. Do not assume that every feature advertised by other enterprise providers is included: legal hold, centralized archive recovery, detailed audit logs and contractual service-level guarantees must be checked individually before purchase." },
        { type: "p", text: "Some services offer organization recovery keys, but MailCripty must not be described as providing an administrator override for a user's Master Password. Its recovery mechanism is the user's personal Recovery Kit. Managing an address or disabling access is not the same as obtaining the keys to historical encrypted messages." },
        { type: "p", text: "Plan authorized handover and exports before a staff member leaves, with clear consent, secure storage and legal advice where required. Define a retention policy for business records and limit access to the people who need it. Never rely on an assumed emergency backdoor to guarantee access to an encrypted archive." },
      ],
    },
    {
      id: "master-password",
      title: "How should you protect the Master Password and recovery material?",
      blocks: [
        { type: "p", text: "The login password and Master Password serve different purposes. Account authentication establishes who you are; the Master Password unlocks the vault's protected keys. Changing a login password does not automatically recover encrypted content. MailCripty does not know your Master Password and support cannot bypass it." },
        { type: "image", src: securityKey.url, alt: "A hardware security key with a blue touch sensor, illustrating an additional account protection factor." },
        { type: "p", text: "Create a strong, unique Master Password and generate your personal Recovery Kit. Keep the kit offline in a secure place, separate from the device used every day. Anyone who obtains recovery material may gain access to the vault, so treat it as a sensitive secret. Without the Master Password and without a usable Recovery Kit, protected data may be permanently inaccessible." },
        { type: "p", text: "Use multi-factor authentication for account access. Where a service supports hardware security keys or passkeys, verify device and recovery compatibility and keep a backup authentication method securely. In MailCripty, passkey login does not replace the Master Password and does not bypass the required second-factor verification. A hardware key shown here illustrates account protection, not a universal vault-unlocking method." },
        { type: "p", text: "Keep operating systems and clients updated, lock devices when unattended and review browser extensions. For payment instructions, confirm new or changed bank details through an independently verified phone number. Encryption alone cannot prevent fraud by a compromised sender or an authorized recipient." },
      ],
    },
    {
      id: "migration",
      title: "How do you build a practical migration plan?",
      blocks: [
        { type: "p", text: "Begin with an inventory of accounts, important contacts, retention obligations and archive size. Classify the most sensitive exchanges and choose an appropriate encrypted channel for each. Test internal encrypted messages, protected external sharing, ordinary incoming mail and recovery as separate flows so that their differences are understood." },
        { type: "p", text: "Move a small set of non-sensitive communications first, verify delivery and export, then migrate in stages. Agree on procedures with advisers and staff, including payment verification and what to do if a device or account is compromised. Reassess permissions and retention periodically instead of assuming the initial configuration will remain adequate." },
      ],
    },
  ],
  faq: [
    { q: "Can my email provider see encrypted attachments?", a: "When attachments are end-to-end encrypted with keys unavailable to the provider, it cannot read their contents. File names, sizes and previews depend on the implementation and are not automatically hidden. Ordinary incoming external mail is not retroactively end-to-end encrypted by encrypting it for storage." },
    { q: "Is Gmail secure enough for a high net worth individual?", a: "Gmail provides substantial account and transport protections, but ordinary personal Gmail is not zero-knowledge email by default. Suitability depends on the threat model and configuration. If your requirement is that the provider cannot read sensitive content, use a channel that explicitly provides that property." },
    { q: "What happens if I lose my Master Password?", a: "In MailCripty, a previously generated personal Recovery Kit can help restore access to the vault. Without the Master Password or a usable kit, the provider and an organization administrator cannot recover protected content. A login password reset or passkey is not a substitute." },
    { q: "Does zero-knowledge encryption prevent government data requests?", a: "No. The provider must comply with applicable law and may disclose ciphertext and information it actually holds, including metadata. The protection is that it cannot supply readable protected content when it does not possess the decryption keys." },
    { q: "Why consider an enterprise email plan for a family office?", a: "To manage domains, addresses and team access coherently rather than relying on personal accounts. Confirm the actual administrative tools, retention capabilities, support and contractual guarantees. Do not assume enterprise access includes recovery of a user's Master Password." },
  ],
  checklist: {
    title: "Checklist: selecting your digital perimeter",
    items: [
      "Map encryption boundaries: internal encrypted mail, protected external sharing and ordinary internet mail.",
      "Check visible metadata, logging, tracking images and retention periods.",
      "Inspect cryptographic documentation and distinguish source publication from an independent audit.",
      "Review jurisdiction, subprocessors, contracts and legal record-keeping duties.",
      "Test personal recovery and plan authorized staff handover without an administrator backdoor.",
    ],
  },
};

export const PRIVACY_POST_IT: BlogPost = {
  slug: "privacy-email-grandi-patrimoni-guida-2026",
  lang: "it",
  alternate: "email-privacy-for-high-net-worth-individuals-a-2026-guide",
  author: "Luca Algeri",
  title: "Privacy delle email per chi gestisce grandi patrimoni: guida 2026",
  description: "Una guida pratica per proteggere la corrispondenza finanziaria riservata nel 2026: cifratura zero-knowledge, metadati, trasparenza crittografica, giurisdizione, family office e recupero sicuro.",
  date: "2026-11-10",
  dateLabel: "10 novembre 2026",
  readMinutes: 11,
  takeaways: [
    "Scegli una cifratura le cui chiavi restano sotto il tuo controllo, senza affidarti soltanto alla reputazione del fornitore.",
    "Distingui contenuti cifrati e metadati: la cifratura non nasconde automaticamente chi comunica con chi.",
    "Verifica codice e rapporti di audit indipendenti: pubblicare il codice non dimostra che un servizio sia stato sottoposto ad audit.",
    "Combina protezione del dispositivo, autenticazione a più fattori e Recovery Kit offline.",
    "Pianifica la continuità del family office senza presumere che un amministratore possa recuperare la Master Password di un utente.",
  ],
  sections: [
    {
      id: "zero-knowledge",
      title: "Come protegge la corrispondenza finanziaria l’architettura zero-knowledge?",
      blocks: [
        { type: "p", text: "Proteggere la privacy delle email di chi possiede o gestisce grandi patrimoni significa verificare l’architettura tecnica, non limitarsi a scegliere un marchio conosciuto. Documenti fiscali, contratti, istruzioni di investimento e corrispondenza personale rivelano beni e relazioni. Chiediti chi può decifrare i contenuti, dove vengono generate le chiavi e quali informazioni restano visibili durante la consegna." },
        { type: "p", text: "Con la cifratura end-to-end lato client, il contenuto viene cifrato sul dispositivo del mittente e decifrato dal destinatario autorizzato. Un sistema zero-knowledge impedisce al fornitore di leggere i contenuti protetti da questo schema perché non dispone delle chiavi necessarie. TLS, invece, protegge la connessione ma da solo non impedisce a un servizio di posta di leggere i messaggi sui propri server." },
        { type: "p", text: "La distinzione è importante quando valuti MailCripty: i messaggi interni cifrati e la condivisione esterna protetta sono diversi dalla normale posta ricevuta da internet. Un messaggio esterno inviato senza cifratura end-to-end viene elaborato dall’infrastruttura di ricezione prima di essere cifrato per l’archiviazione nella cassetta del destinatario. Cifrarlo dopo la ricezione non rende retroattivamente end-to-end il suo percorso. Anche l’invio esplicitamente non cifrato è un’opzione separata che richiede conferma." },
        { type: "p", text: "Questa guida esamina i criteri pratici per scegliere un servizio e organizzare le comunicazioni di un family office, la struttura che amministra gli interessi di una famiglia con un patrimonio significativo. La cifratura riduce l’esposizione, ma nessun servizio offre privacy assoluta: dispositivi compromessi, destinatari, metadati e obblighi legali restano parte della valutazione. Scegli il canale in base alla sensibilità di ogni documento, senza considerare tutte le email ugualmente protette." },
      ],
    },
    {
      id: "metadati",
      title: "Quali metadati restano visibili anche se il messaggio è cifrato?",
      blocks: [
        { type: "p", text: "Cifrare il corpo del messaggio non nasconde necessariamente indirizzi di mittente e destinatario, orari di consegna, dimensioni, indirizzi IP o oggetto. Ciò che è visibile dipende dal protocollo e dall’implementazione. La posta tradizionale richiede informazioni di instradamento: una promessa di contenuti cifrati non va quindi confusa con una promessa di comunicazioni anonime." },
        { type: "p", text: "Per un family office, la frequenza delle email verso una banca privata, un consulente fiscale o un intermediario può rivelare relazioni senza rivelare il testo. Un aggressore può usare questi indizi per costruire messaggi di phishing mirati, impersonare un consulente fidato o inviare istruzioni di pagamento fraudolente proprio quando è attesa una transazione." },
        { type: "p", text: "Chiedi al fornitore quali intestazioni cifra, quali registri di consegna e accesso conserva, per quanto tempo e quali terze parti li elaborano. Evita numeri di conto, importi e dettagli legali riservati nell’oggetto. Usa alias distinti per ruolo per limitare l’esposizione dell’indirizzo principale, ricordando che gli alias non sono un sistema di anonimato." },
        { type: "p", text: "Pixel di tracciamento e immagini remote possono anche rivelare quando un messaggio viene aperto. MailCripty blocca inizialmente le immagini remote e permette di autorizzarle per uno specifico mittente. Rivedi periodicamente questi consensi: un nome visualizzato che sembra familiare non prova da solo l’identità del mittente." },
      ],
    },
    {
      id: "modello-economico",
      title: "Pagare un servizio di posta garantisce la privacy dei dati?",
      blocks: [
        { type: "p", text: "No. Un abbonamento può allineare gli interessi del fornitore a quelli degli utenti, ma il prezzo da solo non dimostra cifratura zero-knowledge o assenza di tracciamento. I servizi gratuiti hanno modelli economici differenti: non è corretto presumere che tutti vendano il contenuto delle caselle o analizzino documenti finanziari per la pubblicità. Valuta l’informativa privacy e le protezioni tecniche effettive." },
        { type: "p", text: "I servizi tradizionali possono elaborare i messaggi per ricerca, antispam e altre funzioni quando la loro infrastruttura ha accesso al contenuto. Un servizio zero-knowledge limita l’accesso ai contenuti coperti dal proprio schema crittografico. Confronta direttamente questi confini, compresi gestione della posta esterna, diagnostica, prevenzione degli abusi e conservazione dei metadati." },
        { type: "table", head: ["Criterio", "Cifratura gestita dal fornitore", "Cifratura zero-knowledge lato client"], rows: [
          ["Controllo delle chiavi", "Il fornitore gestisce le chiavi usate sui server", "L’utente controlla le chiavi dei contenuti protetti"],
          ["Accesso ai contenuti", "Il fornitore può essere in grado di decifrare i messaggi", "Il fornitore non legge i contenuti protetti da questo schema"],
          ["Metadati", "Dipende da protocollo e conservazione", "Richiedono comunque una valutazione separata"],
          ["Richieste legali", "Possono essere disponibili contenuti leggibili", "Possono essere consegnati dati cifrati e metadati disponibili"],
          ["Dispositivo compromesso", "Può esporre messaggi leggibili", "Può esporre anche i messaggi dopo la decifratura"],
        ] },
        { type: "p", text: "MailCripty offre una prova gratuita di 30 giorni con 500 MB e carta richiesta all’inizio. Al 20° giorno viene inviata un’email di promemoria; dopo la prova parte Pro, salvo disdetta. Prima di spostare un archivio di lungo periodo, controlla piani e condizioni aggiornati e prova il servizio con messaggi non riservati." },
      ],
    },
    {
      id: "trasparenza-crittografica",
      title: "Che cosa verificare nel modulo crittografico?",
      blocks: [
        { type: "p", text: "Un modulo crittografico pubblico permette agli specialisti di esaminare come vengono create, usate e protette le chiavi. MailCripty documenta AES-256-GCM per la cifratura dei contenuti, RSA-OAEP 2048 per proteggere le chiavi di cifratura e PBKDF2 con 250.000 iterazioni per derivare la chiave dalla Master Password. Implementazione e parametri contano quanto i nomi degli algoritmi." },
        { type: "image", src: cryptographicReview.url, alt: "Una lente d’ingrandimento esamina uno schema tecnico, a illustrazione della revisione del codice crittografico." },
        { type: "p", text: "Controlla generazione casuale, gestione dei nonce, conservazione delle chiavi, cifratura autenticata e procedure di recupero. Chiedi se una valutazione di sicurezza indipendente copre l’implementazione attuale, chi l’ha svolta e se risultati e correzioni sono pubblici. La disponibilità open-source non equivale a un audit indipendente e un audit non garantisce l’assenza di vulnerabilità." },
        { type: "p", text: "Preferisci standard crittografici consolidati e implementazioni mantenute agli algoritmi proprietari. Fai valutare il sistema da uno specialista qualificato rispetto ai tuoi rischi, comprese estensioni del browser, aggiornamenti, dipendenze e compromissione dei dispositivi. Anche una procedura trasparente per segnalare vulnerabilità è un indicatore utile della maturità operativa." },
      ],
    },
    {
      id: "giurisdizione",
      title: "Come influiscono giurisdizione e GDPR sulla privacy delle email?",
      blocks: [
        { type: "p", text: "Esamina sede legale del fornitore, luoghi di hosting, subfornitori e trasferimenti internazionali. Il GDPR stabilisce un quadro di protezione dei dati personali, ma non esenta nessuno dalle richieste legittime delle autorità e non certifica la sicurezza di un servizio soltanto perché opera in Europa." },
        { type: "p", text: "Un fornitore che non possiede le chiavi non può consegnare contenuti leggibili che non è in grado di decifrare. Può però essere tenuto a fornire dati cifrati, informazioni sull’account, documenti di pagamento o metadati disponibili. Gli obblighi legali possono anche riguardare registrazioni future. L’architettura zero-knowledge riduce una possibilità di accesso, ma non crea immunità da indagini o comunicazioni legalmente dovute." },
        { type: "p", text: "Per un family office, valuta accordi sul trattamento dei dati, tempi di conservazione, cancellazione e notifiche delle violazioni insieme alla cifratura. Chiedi al consulente legale di esaminare gli obblighi nelle giurisdizioni rilevanti. Non considerare la posta cifrata un modo per evitare gli obblighi di conservazione documentale o altre responsabilità legali." },
      ],
    },
    {
      id: "family-office",
      title: "Quali controlli amministrativi servono a un family office?",
      blocks: [
        { type: "p", text: "Un family office ha bisogno della titolarità del proprio dominio, di ingresso e uscita dei collaboratori controllati, di permessi chiari e di un piano di continuità. Il personale non dovrebbe gestire corrispondenza essenziale tramite account personali scollegati. Separa ruoli e indirizzi per finanza, amministrazione e fornitori e documenta chi è autorizzato a eseguire istruzioni di pagamento." },
        { type: "p", text: "Gli strumenti aziendali di MailCripty supportano domini personalizzati e gestione dei membri. Non presumere che includano ogni funzione pubblicizzata da altri servizi Enterprise: conservazione per contenziosi, recupero centralizzato degli archivi, registri di audit dettagliati e garanzie contrattuali di disponibilità vanno verificati singolarmente prima dell’acquisto." },
        { type: "p", text: "Alcuni servizi prevedono chiavi di recupero dell’organizzazione, ma MailCripty non va descritto come dotato di un accesso amministrativo che aggira la Master Password dell’utente. Il suo meccanismo di recupero è il Recovery Kit personale. Gestire un indirizzo o disabilitare un accesso non significa possedere le chiavi dei messaggi storici cifrati." },
        { type: "p", text: "Pianifica passaggio autorizzato delle consegne ed esportazioni prima dell’uscita di un collaboratore, con consenso chiaro, archiviazione sicura e assistenza legale quando necessaria. Definisci una politica di conservazione dei documenti aziendali e limita l’accesso a chi ne ha bisogno. Non affidarti a una presunta porta di emergenza per garantire l’accesso a un archivio cifrato." },
      ],
    },
    {
      id: "master-password",
      title: "Come proteggere Master Password e strumenti di recupero?",
      blocks: [
        { type: "p", text: "Password di accesso e Master Password hanno scopi differenti. L’autenticazione dell’account verifica chi sei; la Master Password sblocca le chiavi protette della cassetta. Cambiare la password di accesso non recupera automaticamente i contenuti cifrati. MailCripty non conosce la tua Master Password e l’assistenza non può aggirarla." },
        { type: "image", src: securityKey.url, alt: "Una chiave di sicurezza hardware con sensore blu, a illustrazione di un fattore aggiuntivo di protezione dell’account." },
        { type: "p", text: "Crea una Master Password robusta e unica e genera il Recovery Kit personale. Conserva il kit offline in un luogo sicuro, separato dal dispositivo usato ogni giorno. Chi ottiene i dati di recupero può acquisire accesso alla cassetta: trattali come un segreto sensibile. Senza Master Password e senza un Recovery Kit utilizzabile, i dati protetti possono diventare definitivamente inaccessibili." },
        { type: "p", text: "Usa l’autenticazione a più fattori per l’accesso all’account. Se un servizio supporta chiavi hardware o passkey, verifica compatibilità e recupero e conserva in sicurezza un metodo di autenticazione di riserva. In MailCripty, l’accesso con passkey non sostituisce la Master Password e non aggira la verifica del secondo fattore richiesta. La chiave hardware illustrata rappresenta la protezione dell’account, non un metodo universale per sbloccare la cassetta." },
        { type: "p", text: "Mantieni aggiornati sistemi operativi e client, blocca i dispositivi quando non li usi e controlla le estensioni del browser. Per le istruzioni di pagamento, conferma coordinate bancarie nuove o modificate tramite un numero di telefono verificato indipendentemente. La cifratura da sola non impedisce frodi da parte di un mittente compromesso o di un destinatario autorizzato." },
      ],
    },
    {
      id: "migrazione",
      title: "Come costruire un piano pratico di migrazione?",
      blocks: [
        { type: "p", text: "Parti dall’inventario di account, contatti importanti, obblighi di conservazione e dimensioni dell’archivio. Classifica gli scambi più riservati e scegli per ciascuno un canale cifrato appropriato. Prova separatamente messaggi interni cifrati, condivisione esterna protetta, normale posta in arrivo e recupero, così che le differenze siano comprese." },
        { type: "p", text: "Sposta prima un gruppo ridotto di comunicazioni non riservate, verifica consegna ed esportazione, poi procedi per fasi. Concorda le procedure con consulenti e collaboratori, comprese verifica dei pagamenti e azioni in caso di account o dispositivo compromesso. Riesamina periodicamente permessi e conservazione, senza presumere che la configurazione iniziale resti sempre adeguata." },
      ],
    },
  ],
  faq: [
    { q: "Il fornitore può vedere gli allegati cifrati?", a: "Se gli allegati sono cifrati end-to-end con chiavi non disponibili al fornitore, non può leggerne il contenuto. Nomi, dimensioni e anteprime dipendono dall’implementazione e non sono automaticamente nascosti. Cifrare per l’archiviazione una normale email esterna non rende retroattivamente end-to-end la sua trasmissione." },
    { q: "Gmail è abbastanza sicuro per chi gestisce grandi patrimoni?", a: "Gmail offre importanti protezioni dell’account e del trasporto, ma la normale posta personale Gmail non è zero-knowledge per impostazione predefinita. L’adeguatezza dipende dai rischi e dalla configurazione. Se vuoi che il fornitore non possa leggere contenuti riservati, scegli un canale che garantisca esplicitamente questa proprietà." },
    { q: "Che cosa succede se perdo la Master Password?", a: "In MailCripty, il Recovery Kit personale generato in precedenza può aiutare a ripristinare l’accesso alla cassetta. Senza Master Password o kit utilizzabile, né il fornitore né l’amministratore aziendale possono recuperare i contenuti protetti. Reimpostare la password di accesso o usare una passkey non li sostituisce." },
    { q: "La cifratura zero-knowledge impedisce le richieste delle autorità?", a: "No. Il fornitore deve rispettare la legge applicabile e può consegnare dati cifrati e informazioni che possiede realmente, compresi metadati. La protezione consiste nel non poter fornire contenuti protetti leggibili quando non dispone delle chiavi di decifratura." },
    { q: "Perché valutare un piano email Enterprise per un family office?", a: "Per gestire in modo coerente domini, indirizzi e accessi del team invece di dipendere da account personali. Verifica strumenti amministrativi effettivi, conservazione, assistenza e garanzie contrattuali. Non presumere che il piano Enterprise includa il recupero della Master Password di un utente." },
  ],
  checklist: {
    title: "Checklist: scegliere il proprio perimetro digitale",
    items: [
      "Mappa i confini della cifratura: posta interna cifrata, condivisione esterna protetta e normale posta internet.",
      "Controlla metadati visibili, registri, immagini di tracciamento e tempi di conservazione.",
      "Esamina la documentazione crittografica distinguendo pubblicazione del codice e audit indipendente.",
      "Valuta giurisdizione, subfornitori, contratti e obblighi legali di conservazione.",
      "Prova il recupero personale e pianifica passaggi di consegne autorizzati senza porte di servizio amministrative.",
    ],
  },
};