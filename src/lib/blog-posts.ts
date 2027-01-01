import { POST_QUANTUM_EN, POST_QUANTUM_IT } from "./blog-posts-post-quantum";
import { THREE_SECURITY_PILLARS_IT, THREE_SECURITY_PILLARS_EN } from "./blog-posts-three-security-pillars";
import { GERMANY_INFRASTRUCTURE_POST_EN, GERMANY_INFRASTRUCTURE_POST_IT } from "./blog-posts-germany-infrastructure";
import { JURISDICTION_POST_EN, JURISDICTION_POST_IT } from "./blog-posts-jurisdiction";
import { ENCRYPTION_CHAIN_POST_EN, ENCRYPTION_CHAIN_POST_IT } from "./blog-posts-encryption-chain";
import { SECURITY_ARCHITECTURE_POST_EN, SECURITY_ARCHITECTURE_POST_IT } from "./blog-posts-security-architecture";
import { MAILBIRD_POST_EN, MAILBIRD_POST_IT } from "./blog-posts-mailbird";
import { AI_ACT_POST_EN, AI_ACT_POST_IT } from "./blog-posts-ai-act";
import { ENTERPRISE_REMOTE_POST_EN, ENTERPRISE_REMOTE_POST_IT } from "./blog-posts-enterprise-remote";
import { PROVIDER_POST_EN, PROVIDER_POST_IT } from "./blog-posts-provider";
import { SECURITY_POST_EN } from "./blog-posts-security-en";
import { PRIVACY_POST_EN, PRIVACY_POST_IT } from "./blog-posts-privacy";
import { WINDOWS_POST_EN, WINDOWS_POST_IT } from "./blog-posts-windows";
import { blogLangOrder, type BlogLang } from "./blog-languages";
import { TRANSLATION_META } from "./blog/translation-index";

export type BlogBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "image"; src: string; alt: string; width?: number; height?: number; portrait?: boolean }
  | { type: "articles"; items: { slug: string; text: string }[] }
  | { type: "table"; head: string[]; rows: string[][] };

export type BlogPost = {
  slug: string;
  lang: BlogLang;
  /** slug of the English version: it identifies every language of the same article */
  alternate?: string;
  author?: string;
  title: string;
  description: string;
  date: string; // ISO
  dateLabel: string;
  readMinutes: number;
  takeaways: string[];
  sections: { id: string; title: string; blocks: BlogBlock[] }[];
  faq: { q: string; a: string }[];
  checklist: { title: string; items: string[] };
};

/** Campi sufficienti per elencare un articolo senza scaricarne il corpo. */
export type BlogPostMeta = Pick<
  BlogPost,
  "slug" | "lang" | "alternate" | "author" | "title" | "description" | "date" | "dateLabel" | "readMinutes"
>;

export const BLOG_POSTS: BlogPost[] = [
  POST_QUANTUM_EN,
  POST_QUANTUM_IT,
  THREE_SECURITY_PILLARS_IT,
  THREE_SECURITY_PILLARS_EN,
  ENCRYPTION_CHAIN_POST_IT,
  ENCRYPTION_CHAIN_POST_EN,
  JURISDICTION_POST_IT,
  JURISDICTION_POST_EN,
  GERMANY_INFRASTRUCTURE_POST_IT,
  GERMANY_INFRASTRUCTURE_POST_EN,
  SECURITY_ARCHITECTURE_POST_IT,
  SECURITY_ARCHITECTURE_POST_EN,
  MAILBIRD_POST_IT,
  MAILBIRD_POST_EN,
  AI_ACT_POST_IT,
  AI_ACT_POST_EN,
  ENTERPRISE_REMOTE_POST_IT,
  ENTERPRISE_REMOTE_POST_EN,
  WINDOWS_POST_IT,
  WINDOWS_POST_EN,
  PRIVACY_POST_IT,
  PRIVACY_POST_EN,
  PROVIDER_POST_IT,
  PROVIDER_POST_EN,
  SECURITY_POST_EN,
  {
    slug: "sicurezza-informazioni-aziendali",
    lang: "it",
    alternate: "corporate-information-security-protecting-assets-2026",
    author: "Luke Algers",
    title: "Sicurezza delle informazioni aziendali: come proteggere i dati nel 2026",
    description:
      "Dalla difesa del perimetro alla cifratura zero-knowledge: come proteggere contratti, fatture e dati fiscali con crittografia lato client, codice verificabile e prova crittografica per il GDPR.",
    date: "2026-11-01",
    dateLabel: "1 novembre 2026",
    readMinutes: 12,
    takeaways: [
      "Adotta un'architettura zero-knowledge: anche se il server viene violato, i dati restano un blocco illeggibile.",
      "Sposta l'attenzione dal perimetro di rete alla cifratura del singolo documento con AES-256-GCM e RSA-OAEP 2048.",
      "Tieni Master Password e chiavi private solo sul dispositivo, mai sui server del fornitore.",
      "Verifica il codice degli strumenti di sicurezza per escludere tracciamenti nascosti e restare conforme al GDPR.",
      "Distingui la sicurezza informatica dalla sicurezza delle informazioni: conta l'integrità e la riservatezza del dato, non solo l'hardware.",
    ],
    sections: [
      {
        id: "integrita",
        title: "La sicurezza delle informazioni parte dall'integrità del dato",
        blocks: [
          { type: "p", text: "Proteggere i dati aziendali significa garantirne riservatezza, integrità e disponibilità. La riservatezza tiene le informazioni lontane da chi non è autorizzato; l'integrità assicura che non vengano alterate durante l'archiviazione o la trasmissione; la disponibilità permette alle persone autorizzate di accedervi quando serve." },
          { type: "p", text: "Servono insieme controlli tecnici (firewall, autenticazione a più fattori, rilevamento automatico delle minacce) e regole organizzative chiare su come condividere, conservare ed eliminare i dati. Le regole devono essere semplici e applicabili, altrimenti l'errore umano vanifica le protezioni tecniche." },
          { type: "p", text: "L'architettura zero-knowledge cifra i dati direttamente sul dispositivo dell'utente prima che raggiungano il server. Le chiavi vengono generate e conservate in locale: il fornitore non può decifrare nulla e non può essere costretto a consegnare ciò che non è in grado di leggere." },
          { type: "p", text: "Un sistema zero-knowledge resta forte solo se lo è anche l'ambiente locale: una Master Password debole o un dispositivo compromesso aprono la porta agli attacchi. Affianca alla cifratura requisiti minimi per le password e protezioni sui dispositivi." },
        ],
      },
      {
        id: "cifratura-lato-client",
        title: "La cifratura lato client crea un confine che il fornitore non può superare",
        blocks: [
          { type: "p", text: "In un'architettura zero-knowledge il modulo crittografico gira interamente nel browser o nell'app desktop. Email e allegati vengono cifrati con AES-256-GCM prima di lasciare il dispositivo: una cifratura autenticata, veloce, che garantisce anche l'integrità del contenuto in transito e sui dischi del fornitore." },
          { type: "p", text: "I servizi email tradizionali come Gmail, Zoho o Fastmail funzionano invece su un modello di fiducia: cifrano il traffico, ma gestiscono loro le chiavi e possono leggere i contenuti sui propri server per indicizzarli o analizzarli. Questo li rende accessibili agli amministratori interni e consegnabili in chiaro in caso di richiesta legale." },
          { type: "p", text: "Con la cifratura lato client il fornitore diventa un custode cieco: conserva blocchi cifrati ma non possiede le chiavi per leggerli. Anche in caso di violazione totale del server, i dati rubati restano inutilizzabili. Il funzionamento del modulo è documentato nella pagina del codice crittografico di MailCripty." },
          {
            type: "table",
            head: ["Caratteristica", "Email tradizionale (Zoho/Fastmail)", "Email zero-knowledge (MailCripty)"],
            rows: [
              ["Dove avviene la cifratura", "Sul server (chiavi del fornitore)", "Sul dispositivo (chiavi dell'utente)"],
              ["Accesso ai dati", "Il fornitore può decifrare", "Il fornitore non vede il testo"],
              ["Algoritmo principale", "TLS in transito, AES a riposo gestito dal server", "AES-256-GCM gestito dal client"],
              ["Richieste delle autorità", "Può consegnare contenuti in chiaro", "Può consegnare solo dati cifrati"],
              ["Rischio dipendente infedele", "Il personale può accedere", "Il personale non può leggere"],
            ],
          },
        ],
      },
      {
        id: "codice-verificabile",
        title: "Il codice verificabile elimina il costo nascosto del tracciamento",
        blocks: [
          { type: "p", text: "«Zero tracciamento» è spesso solo uno slogan, finché il codice che gira nel browser non è ispezionabile. Senza poter controllare gli script lato client, un'azienda non può sapere se metadati o chiavi vengono raccolti di nascosto." },
          { type: "p", text: "La trasparenza dell'implementazione crittografica è il modo oggettivo per distinguere un servizio sicuro da una facciata di marketing. Un servizio di posta cifrata serio dichiara e mostra i propri parametri: MailCripty, per esempio, deriva la chiave dalla Master Password con Argon2id (64 MiB, 3 passate), così chi si occupa di sicurezza può verificare la resistenza agli attacchi a forza bruta e che la cifratura avvenga in locale." },
          { type: "p", text: "Se un fornitore rifiuta di mostrare il codice lato client, la promessa di riservatezza è un invito a fidarsi di una scatola nera. Pretendi strumenti che consentano una verifica indipendente delle loro affermazioni crittografiche." },
        ],
      },
      {
        id: "documenti-fiscali",
        title: "Fatture e documenti fiscali richiedono isolamento a livello di singolo documento",
        blocks: [
          { type: "p", text: "Commercialisti e consulenti gestiscono contratti firmati, fatture e dati fiscali: un bersaglio primario per spionaggio e furto d'identità. Le suite d'ufficio generiche privilegiano la comodità rispetto all'isolamento crittografico." },
          { type: "p", text: "Accumulare questi file in un normale cloud significa che una sola credenziale rubata può esporre anni di storia finanziaria, perché le chiavi le gestisce il fornitore." },
          { type: "p", text: "L'email cifrata end-to-end trasforma ogni messaggio in un contenitore isolato: cifrato sul dispositivo del mittente, decifrato solo su quello del destinatario. Se il server viene compromesso, messaggi e allegati restano stringhe illeggibili, e la violazione di una comunicazione non compromette l'intero archivio. Controlla sulla pagina dei piani lo spazio disponibile in base alle tue esigenze di conservazione." },
        ],
      },
      {
        id: "aziende",
        title: "Sopra i 100 utenti servono regole, non scelte individuali",
        blocks: [
          { type: "p", text: "Oltre una certa dimensione la sicurezza non può dipendere dalla buona volontà dei singoli: accesso, condivisione e conservazione dei dati vanno governati centralmente, così la protezione diventa una funzione dell'infrastruttura." },
          { type: "p", text: "Nei sistemi zero-knowledge solo l'utente possiede la chiave della propria cassetta. Questo protegge dagli attacchi esterni, ma significa anche che nessuno — nemmeno il fornitore — può recuperare una Master Password dimenticata. MailCripty non ha porte di servizio: per questo ogni utente genera un Recovery Kit personale da conservare offline." },
          { type: "p", text: "In un'organizzazione, quindi, la continuità operativa si pianifica prima: definisci una procedura per far conservare i Recovery Kit in un luogo sicuro e offline, e usa il pannello dei domini aziendali per gestire indirizzi e membri del team. Evita sempre le «backdoor»: indeboliscono la sicurezza di tutti." },
        ],
      },
      {
        id: "gdpr",
        title: "La conformità passa dalle caselle da spuntare alla prova crittografica",
        blocks: [
          { type: "p", text: "Gli accordi sul trattamento dei dati restano obbligatori, ma non bastano più come prova principale durante un controllo: chi verifica chiede di dimostrare che l'architettura stessa impedisce accessi non autorizzati." },
          { type: "p", text: "Il GDPR premia la protezione dei dati fin dalla progettazione (art. 25): se il fornitore non ha i mezzi tecnici per leggere i dati, il trattamento non autorizzato diventa impossibile, non solo vietato. Il fornitore esce dal perimetro di fiducia e l'ambito dell'audit si riduce." },
          { type: "p", text: "Documenta i flussi di cifratura e scegli fornitori con schemi crittografici trasparenti, verificabili senza accedere ai dati. Valutare la conformità GDPR di un servizio oggi significa esaminare le sue capacità zero-knowledge e la gestione delle chiavi." },
        ],
      },
    ],
    faq: [
      { q: "Che cos'è la sicurezza delle informazioni, in parole semplici?", a: "È l'insieme delle pratiche che proteggono i dati da accessi, usi, divulgazioni, modifiche o distruzioni non autorizzate, mantenendoli riservati, integri e disponibili per chi ne ha diritto." },
      { q: "Perché la sicurezza delle informazioni è importante?", a: "Previene perdite economiche, sanzioni e danni alla reputazione in caso di violazione, e garantisce la continuità dell'attività proteggendo i dati da cui l'azienda dipende ogni giorno." },
      { q: "Sicurezza delle informazioni e sicurezza informatica sono la stessa cosa?", a: "No. La sicurezza delle informazioni protegge i dati in ogni forma, anche cartacea; la sicurezza informatica (cybersecurity) riguarda i dati digitali e i sistemi che li contengono. Una buona strategia aziendale le integra entrambe." },
      { q: "Quali sono i 4 tipi di sicurezza delle informazioni?", a: "Si citano di solito sicurezza di rete, sicurezza del cloud, sicurezza delle applicazioni e sicurezza dell'infrastruttura: ognuna copre un livello diverso dell'ambiente aziendale." },
      { q: "MailCripty può recuperare la mia Master Password?", a: "No. Con l'architettura zero-knowledge la Master Password non lascia mai il tuo dispositivo. Per questo MailCripty ti fa generare un Recovery Kit personale da conservare in un luogo sicuro." },
    ],
    checklist: {
      title: "Checklist: scegliere un'infrastruttura per la sovranità dei dati",
      items: [
        "Verifica i confini di accesso: il tuo fornitore cloud può decifrare i dati aziendali senza la tua autorizzazione?",
        "Verifica il codice: lo strumento scelto permette di ispezionare il codice per escludere tracciamenti nascosti?",
        "Valuta l'isolamento: fatture e documenti di valore sono cifrati singolarmente, così che una violazione non comprometta tutto l'archivio?",
        "Controlla le regole: dove dipendi ancora dalla discrezione dei dipendenti invece che da politiche crittografiche automatiche?",
        "Metti alla prova la conformità: i tuoi report si basano su caselle spuntate o su prove crittografiche verificabili?",
      ],
    },
  },
];

export function isBlogPostPublished(post: { date: string }, now = new Date()) {
  // Date-only entries retain midnight UTC; timestamp entries support exact scheduling.
  const publication = Date.parse(post.date.length === 10 ? `${post.date}T00:00:00Z` : post.date);
  return Number.isFinite(publication) && publication <= now.getTime();
}

/** Every language of one article shares the English slug as its group. */
export function articleGroup(post: BlogPostMeta): string {
  return post.lang === "en" ? post.slug : post.alternate ?? post.slug;
}

/** Metadata of every language version available in the catalog. */
export const BLOG_INDEX: BlogPostMeta[] = [...BLOG_POSTS, ...TRANSLATION_META];

function byArticleThenLanguage(a: BlogPostMeta, b: BlogPostMeta) {
  const group = articleGroup(a).localeCompare(articleGroup(b));
  return group !== 0 ? group : blogLangOrder(a.lang) - blogLangOrder(b.lang);
}

/** Every published version, English first inside each article. */
export function getPublishedPosts(now = new Date()): BlogPostMeta[] {
  return BLOG_INDEX.filter((post) => isBlogPostPublished(post, now)).sort(byArticleThenLanguage);
}

/** One entry per article in the requested language, falling back to English. */
export function getPublishedArticles(now = new Date(), lang = "en"): BlogPostMeta[] {
  const groups = new Map<string, BlogPostMeta[]>();
  for (const post of getPublishedPosts(now)) {
    const group = articleGroup(post);
    const versions = groups.get(group);
    if (versions) versions.push(post);
    else groups.set(group, [post]);
  }
  return [...groups.values()]
    .map((versions) => versions.find((v) => v.lang === lang) ?? versions.find((v) => v.lang === "en") ?? versions[0])
    .filter((v): v is BlogPostMeta => v !== undefined)
    .sort((a, b) => b.date.localeCompare(a.date) || articleGroup(a).localeCompare(articleGroup(b)));
}

/** All published languages of one article, English first. */
export function getArticleVersions(group: string, now = new Date()): BlogPostMeta[] {
  return getPublishedPosts(now).filter((post) => articleGroup(post) === group);
}

export function findPostMeta(slug: string): BlogPostMeta | undefined {
  return BLOG_INDEX.find((post) => post.slug === slug);
}
