import type { BlogPost } from "./blog-posts";

const IT = "sicurezza-mailcripty-cifratura-ibrida-open-source-doppia-firma";
const EN = "mailcripty-security-hybrid-encryption-open-source-dual-signatures";

export const THREE_SECURITY_PILLARS_IT: BlogPost = {
  slug: IT,
  lang: "it",
  alternate: EN,
  author: "Luke Algers",
  title: "Tre pilastri della sicurezza MailCripty: cifratura ibrida, codice aperto e doppia firma",
  description: "Perché cifratura RSA-OAEP + ML-KEM-768, modulo crittografico open source allineato all'app e doppia firma degli aggiornamenti desktop proteggono aspetti diversi della stessa piattaforma.",
  date: "2027-01-10T00:10:00Z",
  dateLabel: "10 gennaio 2027",
  readMinutes: 7,
  takeaways: [
    "La cifratura ibrida combina RSA-OAEP e ML-KEM-768 per proteggere la chiave dei contenuti quando il destinatario dispone di una chiave ibrida.",
    "Il modulo crittografico aperto proviene dagli stessi sorgenti dell'app: la trasparenza deve essere verificabile, non soltanto dichiarata.",
    "Gli aggiornamenti desktop richiedono due firme Ed25519 valide, da due ruoli con chiavi distinte fissate nell'app.",
    "Queste protezioni riguardano riservatezza, verificabilità e autenticità: nessuna sostituisce le altre.",
    "Posta SMTP ordinaria, contenuti precedenti e vecchie installazioni desktop hanno limiti diversi, da distinguere con chiarezza.",
  ],
  sections: [
    { id: "insieme", title: "Perché una piattaforma di comunicazione ha bisogno di tre protezioni diverse?", blocks: [
      { type: "p", text: "Un messaggio riservato deve restare leggibile soltanto dalle persone autorizzate. Ma occorre anche poter controllare come viene protetto e impedire che un aggiornamento contraffatto comprometta il programma che lo apre. In MailCripty, cifratura ibrida, codice crittografico aperto e doppia firma desktop rispondono a queste tre esigenze complementari." },
      { type: "p", text: "La sicurezza non è un singolo algoritmo né un'etichetta. È una catena: protezione dei contenuti, gestione delle chiavi, possibilità di verifica e distribuzione affidabile del software. Un punto debole in uno di questi passaggi può ridurre il valore degli altri." },
      { type: "table", head: ["Protezione", "Domanda a cui risponde", "Valore per l'utente"], rows: [
        ["Cifratura ibrida", "Come proteggiamo le chiavi dei contenuti?", "Due meccanismi crittografici invece di uno solo"],
        ["Modulo open source allineato", "Possiamo controllare l'implementazione?", "Sorgenti consultabili e confrontabili"],
        ["Doppia firma desktop", "Chi autorizza l'aggiornamento?", "Due approvazioni crittografiche indipendenti"],
      ] },
    ] },
    { id: "ibrida", title: "Che cosa rende importante la cifratura ibrida RSA-OAEP + ML-KEM-768?", blocks: [
      { type: "p", text: "La cifratura ibrida abbina un meccanismo classico, RSA-OAEP, a ML-KEM-768, progettato per resistere anche ad attacchi con computer quantistici. L'obiettivo è ridurre la dipendenza da una sola famiglia di algoritmi, soprattutto per comunicazioni che devono restare riservate per molti anni." },
      { type: "p", text: "In MailCripty il contenuto resta cifrato con AES-256-GCM. La parte ibrida protegge la chiave AES: due segreti indipendenti, uno ottenuto tramite RSA-OAEP e uno tramite ML-KEM, vengono combinati con HKDF-SHA-256 per derivare la chiave che la racchiude. Aprire una busta ibrida richiede entrambe le componenti." },
      { type: "p", text: "Questo schema è utilizzato per nuovi contenuti cifrati, inclusi messaggi e chat, quando la chiave del destinatario supporta ML-KEM. Se non la supporta, resta disponibile il formato RSA precedente. I messaggi già archiviati non diventano automaticamente ibridi: la compatibilità permette di leggerli senza confondere il vecchio formato con quello nuovo." },
      { type: "ul", items: [
        "Protegge comunicazioni di valore duraturo, come accordi riservati e informazioni professionali.",
        "Affianca la protezione post-quantum al meccanismo classico, senza sostituire la cifratura autenticata dei contenuti.",
        "Mantiene la Master Password e il materiale privato sotto protezione locale: il Kit di ripristino deve essere conservato con cura.",
      ] },
      { type: "p", text: "Non significa sicurezza assoluta o immunità da qualsiasi attacco. La solidità dipende anche dall'implementazione, dalle chiavi e dal dispositivo. Inoltre, la posta SMTP ordinaria con altri fornitori non diventa cifrata end-to-end solo perché la piattaforma dispone di ML-KEM." },
    ] },
    { id: "aperto", title: "Perché il modulo open source deve corrispondere all'app?", blocks: [
      { type: "p", text: "Pubblicare un esempio di cifratura non basta se l'app usa codice diverso. MailCripty rende consultabili i sorgenti del proprio nucleo crittografico e genera il modulo open source a partire dai file dell'app, con controlli automatici che ne verificano l'allineamento." },
      { type: "p", text: "Il perimetro comprende messaggi, allegati e gestione delle chiavi, protezione ibrida, chat e derivazione Argon2id per la Master Password. Chi possiede competenze tecniche può esaminare i passaggi e confrontare i sorgenti, invece di affidarsi soltanto a una descrizione commerciale." },
      { type: "p", text: "Questa trasparenza facilita analisi indipendenti, discussione tecnica e individuazione dei difetti. Non è però una certificazione, non equivale a un audit già eseguito da terzi e non rende automaticamente open source l'intera piattaforma. L'allineamento dei sorgenti non dimostra da solo che ogni pacchetto distribuito sia riproducibile." },
    ] },
    { id: "firme", title: "Come la doppia firma protegge gli aggiornamenti desktop?", blocks: [
      { type: "p", text: "Un aggiornamento può diventare un punto di ingresso per un attacco: chi controlla la distribuzione potrebbe tentare di sostituire un programma affidabile con un file alterato. Per questo non basta verificare che il download sia avvenuto senza errori." },
      { type: "p", text: "Il controllo degli aggiornamenti desktop MailCripty richiede una firma Ed25519 valida per il ruolo di rilascio e una per il ruolo di approvazione. Le due chiavi devono essere distinte e le chiavi pubbliche fidate sono fissate nell'app: non vengono accettate nuove chiavi soltanto perché il server le propone." },
      { type: "p", text: "Separare le due autorizzazioni riduce il rischio associato al furto di una sola chiave. La chiave di approvazione è destinata alla custodia offline; la protezione organizzativa è reale soltanto se chiavi e procedure vengono mantenute separate. Due firme generate con lo stesso segreto non offrirebbero lo stesso beneficio." },
      { type: "p", text: "Il controllo vale per le installazioni desktop che includono entrambe le chiavi e la relativa verifica. Non aggiorna retroattivamente i vecchi client, non certifica che un programma sia privo di difetti e non sostituisce la firma del sistema operativo o le verifiche degli store. Un pacchetto scaricabile non va confuso con un aggiornamento approvato da entrambe le firme." },
    ] },
    { id: "limiti", title: "Quali precauzioni restano indispensabili?", blocks: [
      { type: "p", text: "Le tre protezioni aumentano la robustezza della piattaforma, ma non cancellano i rischi del dispositivo o dell'account. Un computer compromesso può osservare il testo mentre lo leggi; un Kit di ripristino esposto può mettere a rischio l'accesso ai contenuti. Anche indirizzi, orari e altri metadati non sono automaticamente nascosti dalla cifratura del messaggio." },
      { type: "p", text: "Usare MailCripty in modo consapevole significa distinguere il percorso cifrato da quello SMTP ordinario, proteggere Master Password e recupero, mantenere il client aggiornato e consultare le informazioni tecniche. Riservatezza, trasparenza e autenticità diventano così tre criteri concreti per valutare una piattaforma, non tre slogan." },
    ] },
  ],
  faq: [
    { q: "ML-KEM cifra direttamente il testo dei messaggi?", a: "No. AES-256-GCM cifra il contenuto; ML-KEM-768 e RSA-OAEP contribuiscono alla protezione della chiave AES attraverso una derivazione HKDF-SHA-256." },
    { q: "Tutte le email MailCripty sono ibride?", a: "No. Il formato ibrido richiede una chiave del destinatario compatibile. I contenuti precedenti restano leggibili nel loro formato e la posta SMTP ordinaria non diventa end-to-end." },
    { q: "Il modulo aperto significa che tutta la piattaforma è open source?", a: "No. Il modulo copre il nucleo crittografico indicato nell'articolo. La possibilità di consultare i sorgenti non equivale a una certificazione o a un audit indipendente." },
    { q: "Una sola firma è sufficiente per un aggiornamento desktop?", a: "Nei client configurati con entrambi i ruoli, no: serve una firma valida per il rilascio e una per l'approvazione, con chiavi distinte. I vecchi client non acquisiscono questo controllo retroattivamente." },
  ],
  checklist: { title: "Checklist: usare le tre protezioni con consapevolezza", items: [
    "Distingui contenuti interni cifrati e posta SMTP ordinaria.",
    "Conserva Master Password e Kit di ripristino in modo sicuro.",
    "Consulta il perimetro del modulo crittografico aperto, senza confonderlo con un audit.",
    "Usa un client desktop che includa il controllo a due firme.",
    "Proteggi il dispositivo: la cifratura non elimina il rischio del malware locale.",
  ] },
};

export const THREE_SECURITY_PILLARS_EN: BlogPost = {
  slug: EN, lang: "en", alternate: IT, author: "Luke Algers",
  title: "Three pillars of MailCripty security: hybrid encryption, open code and dual signatures",
  description: "Why RSA-OAEP + ML-KEM-768 encryption, an open cryptographic module aligned with the app and dual signatures for desktop updates protect different parts of the same platform.",
  date: "2027-01-10T00:10:00Z", dateLabel: "10 January 2027", readMinutes: 7,
  takeaways: [
    "Hybrid encryption combines RSA-OAEP and ML-KEM-768 to protect content keys when the recipient has a hybrid key.",
    "The open cryptographic module is generated from the app's own sources: transparency should be verifiable.",
    "Desktop updates require two valid Ed25519 signatures from separate roles with distinct keys pinned in the app.",
    "Confidentiality, verifiability and authenticity address different risks; none replaces the others.",
    "Ordinary SMTP email, older content and older desktop installations have different limits.",
  ],
  sections: [
    { id: "together", title: "Why does a communication platform need three different protections?", blocks: [
      { type: "p", text: "A confidential message should remain readable only by authorized people. Users should also be able to examine its protection and prevent a counterfeit update from compromising the application that opens it. MailCripty's hybrid encryption, open cryptographic code and dual desktop signatures address these complementary needs." },
      { type: "p", text: "Security is not a single algorithm or label. It is a chain of content protection, key management, implementation review and trustworthy software distribution. A weak link in one step can undermine the value of the others." },
      { type: "table", head: ["Protection", "Question it answers", "User benefit"], rows: [
        ["Hybrid encryption", "How are content keys protected?", "Two cryptographic mechanisms rather than one"],
        ["Aligned open-source module", "Can we inspect the implementation?", "Sources available for inspection and comparison"],
        ["Dual desktop signatures", "Who authorizes the update?", "Two independent cryptographic approvals"],
      ] },
    ] },
    { id: "hybrid", title: "Why does RSA-OAEP + ML-KEM-768 hybrid encryption matter?", blocks: [
      { type: "p", text: "Hybrid encryption pairs a classical mechanism, RSA-OAEP, with ML-KEM-768, designed to resist attacks involving quantum computers. The goal is to reduce reliance on one algorithm family, particularly for communications that need to remain confidential for years." },
      { type: "p", text: "MailCripty still encrypts content with AES-256-GCM. The hybrid layer protects the AES key: two independent secrets, one delivered through RSA-OAEP and one through ML-KEM, are combined using HKDF-SHA-256 to derive the key that wraps it. Opening a hybrid envelope requires both components." },
      { type: "p", text: "The scheme applies to new encrypted content, including messages and chats, when the recipient's key supports ML-KEM. Otherwise the earlier RSA format remains available. Archived messages do not automatically become hybrid: backward compatibility preserves access without presenting older formats as new ones." },
      { type: "ul", items: [
        "Supports long-lived confidentiality for private agreements and professional information.",
        "Adds a post-quantum mechanism alongside classical protection without replacing authenticated content encryption.",
        "Keeps the Master Password and private material under local protection; the Recovery Kit needs secure custody.",
      ] },
      { type: "p", text: "This is not absolute security or immunity from every attack. Protection also depends on implementation, keys and the device. Ordinary SMTP email exchanged with other providers does not become end-to-end encrypted merely because the platform supports ML-KEM." },
    ] },
    { id: "open", title: "Why should an open-source module match the application?", blocks: [
      { type: "p", text: "Publishing an encryption example is not enough if the application uses different code. MailCripty makes its cryptographic core available for inspection and generates the open-source module from the app's files, with automated checks for alignment." },
      { type: "p", text: "The scope covers messages, attachments and key management, hybrid protection, chats and Argon2id derivation for the Master Password. Technically skilled readers can inspect and compare the sources rather than relying only on a commercial description." },
      { type: "p", text: "Transparency supports independent analysis, technical discussion and defect discovery. It is not a certification or proof that a third-party audit has taken place, and it does not make the entire platform open source. Source alignment alone does not demonstrate that every distributed package is reproducible." },
    ] },
    { id: "signatures", title: "How do dual signatures protect desktop updates?", blocks: [
      { type: "p", text: "Software distribution can become an attack entry point: someone controlling it might try to replace a trusted program with an altered file. Checking that a download completed without transmission errors is therefore not enough." },
      { type: "p", text: "MailCripty's desktop update verification requires a valid Ed25519 signature for the release role and another for the approval role. The keys must be distinct, and trusted public keys are pinned in the app: the server cannot introduce new trusted keys simply by sending them." },
      { type: "p", text: "Separating authorizations reduces the risk associated with theft of a single key. The approval key is intended for offline custody; the organizational benefit depends on keeping keys and procedures separate. Two signatures made with the same secret would not provide the same protection." },
      { type: "p", text: "This check applies to desktop installations containing both keys and the verification logic. It does not retrofit older clients, certify that software is defect-free or replace operating-system signing and store checks. A downloadable package should not be confused with an update approved by both signatures." },
    ] },
    { id: "limits", title: "Which precautions remain essential?", blocks: [
      { type: "p", text: "These protections strengthen the platform but do not remove device or account risks. Malware can observe text while you read it, and an exposed Recovery Kit can threaten content access. Addresses, timestamps and other metadata are not automatically hidden by message encryption." },
      { type: "p", text: "Using MailCripty responsibly means distinguishing encrypted communication from ordinary SMTP, safeguarding the Master Password and recovery material, keeping the client updated and consulting technical information. Confidentiality, transparency and authenticity then become practical criteria rather than slogans." },
    ] },
  ],
  faq: [
    { q: "Does ML-KEM encrypt message text directly?", a: "No. AES-256-GCM encrypts content; ML-KEM-768 and RSA-OAEP contribute to protecting the AES key through HKDF-SHA-256 derivation." },
    { q: "Is every MailCripty email hybrid?", a: "No. Hybrid envelopes require a compatible recipient key. Older content remains readable in its existing format, and ordinary SMTP email does not become end-to-end encrypted." },
    { q: "Does the open module make the entire platform open source?", a: "No. It covers the cryptographic core described here. Inspectable sources do not amount to certification or an independent audit." },
    { q: "Is one signature enough for a desktop update?", a: "Not in clients configured with both roles: a valid release signature and approval signature from distinct keys are required. Older clients do not acquire this check retroactively." },
  ],
  checklist: { title: "Checklist: use these protections responsibly", items: [
    "Distinguish internal encrypted content from ordinary SMTP email.",
    "Keep the Master Password and Recovery Kit secure.",
    "Review the open cryptographic module's scope without confusing it with an audit.",
    "Use a desktop client that includes dual-signature verification.",
    "Protect the device: encryption does not remove the threat of local malware.",
  ] },
};
