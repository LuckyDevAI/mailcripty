import { getUiCopy } from "@/lib/ui-copy";

/** Testi di singole sezioni: italiano e inglese qui, le altre lingue in `i18n/ui/<lingua>.json`. */
export type InteropCopy = {
  title: string;
  body: string;
  link: string;
  popTitle: string;
  eidasT: string;
  eidasD: string;
  enisaT: string;
  enisaD: string;
};

const interopIt: InteropCopy = {
  title: "Interoperabilità aperta",
  body: "MailCripty scambia posta cifrata end-to-end con chiunque sia altrettanto interoperabile: provider, client e organizzazioni che adottano gli standard aperti raccomandati in Europa (OpenPGP, WKD, MTA-STS). Verso le caselle tradizionali non cifrate resta il link protetto a scadenza.",
  link: "Norme Europee: eIDAS 2.0, REM ed ENISA →",
  popTitle: "Norme Europee sull'interoperabilità della posta",
  eidasT: "Regolamento eIDAS 2.0 (EU 2024/1183) e REM (Registered Electronic Mail)",
  eidasD: "L'Unione Europea non impone un protocollo proprietario unico per la posta comune, ma ha definito gli standard per la Posta Elettronica Raccomandata Qualificata (eIDAS REM) tramite gli standard tecnici ETSI EN 319 532 (che a livello italiano corrisponde all'evoluzione della PEC verso la REM europea). Questi standard regolano l'interoperabilità certificata tra gestori europei, la verifica dell'identità tramite EUDI Wallet (European Digital Identity Wallet) e la validità legale della trasmissione.",
  enisaT: "Standard Tecnici Raccomandati da ENISA (Agenzia UE per la Cybersicurezza)",
  enisaD: "Per la posta elettronica E2EE standard su infrastruttura SMTP, l'UE (tramite ENISA e le linee guida nazionali come BSI in Germania o ACN in Italia) riconosce e raccomanda esclusivamente due standard aperti internazionali: OpenPGP (RFC 4880 / RFC 9580) e S/MIME (RFC 8551), accompagnati dai protocolli di trasporto sicuro DANE (RFC 7672) e MTA-STS (RFC 8461).",
};

const interopEn: InteropCopy = {
  title: "Open interoperability",
  body: "MailCripty exchanges end-to-end encrypted mail with anyone equally interoperable: providers, clients and organisations using the open standards recommended in Europe (OpenPGP, WKD, MTA-STS). Traditional unencrypted mailboxes still receive an expiring protected link.",
  link: "European rules: eIDAS 2.0, REM and ENISA →",
  popTitle: "European rules on email interoperability",
  eidasT: "eIDAS 2.0 Regulation (EU 2024/1183) and REM (Registered Electronic Mail)",
  eidasD: "The European Union does not impose a single proprietary protocol for ordinary email, but it has defined the standards for Qualified Registered Electronic Mail (eIDAS REM) through the ETSI EN 319 532 technical standards (in Italy, the evolution of PEC towards the European REM). These standards govern certified interoperability between European providers, identity verification through the EUDI Wallet (European Digital Identity Wallet) and the legal validity of the transmission.",
  enisaT: "Technical standards recommended by ENISA (EU Agency for Cybersecurity)",
  enisaD: "For standard E2EE email over SMTP infrastructure, the EU (through ENISA and national guidelines such as BSI in Germany or ACN in Italy) recognises and recommends only two open international standards: OpenPGP (RFC 4880 / RFC 9580) and S/MIME (RFC 8551), together with the secure transport protocols DANE (RFC 7672) and MTA-STS (RFC 8461).",
};

export type SpamAiCopy = { label: string; body: string; link: string };

const SPAM_AI_TEXT: { it: SpamAiCopy; en: SpamAiCopy } = {
  it: {
    label: "Controllo aggiuntivo con AI",
    body: "Spento finché non lo attivi. Se lo attivi, mittente, oggetto e testo delle email esterne che il filtro interno non riconosce già come spam, e il testo di quelle che segnali come spam, vengono inviati ai modelli di OpenAI e Google tramite Lovable. Delle email classificate come spam conserviamo un estratto per riconoscerne di simili. Le email cifrate tra account MailCripty non vengono mai inviate. Negli alias condivisi serve il consenso di tutti i partecipanti. Puoi spegnerlo quando vuoi. Premi «Salva impostazioni» per confermare.",
    link: "Informativa sulla privacy",
  },
  en: {
    label: "Additional AI check",
    body: "Off until you turn it on. When on, the sender, subject and text of external emails that the internal filter has not already recognised as spam, and the text of those you report as spam, are sent to OpenAI and Google models through Lovable. We keep an excerpt of emails classified as spam to recognise similar ones. Encrypted emails between MailCripty accounts are never sent. Shared aliases need the consent of every participant. You can turn it off at any time. Press “Salva impostazioni” (Save settings) to confirm.",
    link: "Privacy policy",
  },
};

export type DataRegionCopy = {
  needKeys: string;
  verifyFailed: string;
  euTitle: string;
  euDesc: string;
  globalDesc: string;
  note: string;
  storageError: string;
  confirmTitle: string;
  verifyTitle: string;
  verifyDesc: string;
  confirmDesc: string;
  cancel: string;
  verifying: string;
  verify: string;
  okNote: string;
  consent: string;
};

const regionIt: DataRegionCopy = {
  needKeys: "Crea prima la Master Password e le chiavi della cassetta postale.",
  verifyFailed: "Verifica non riuscita: Master Password errata, chiave non leggibile o connessione non disponibile.",
  euTitle: "Unione Europea (consigliata)",
  euDesc: "Preferenza predefinita: datacenter nell'Unione Europea.",
  globalDesc: "Preferenza extra-UE, solo dopo conferma esplicita.",
  note: "Questa scelta salva una preferenza su questo dispositivo: non trasferisce i dati né cambia i server attuali.",
  storageError: "Impossibile salvare la preferenza. Consenti l'archiviazione nel browser e riprova.",
  confirmTitle: "Confermi di voler lasciare la location europea?",
  verifyTitle: "Verifica la Master Password",
  verifyDesc: "Per passare da Europa a Global, inserisci la Master Password della cassetta postale, non la password di accesso. La verifica avviene solo su questo dispositivo e non sblocca la posta.",
  confirmDesc: "La preferenza Global riguarda datacenter anche fuori dall'Unione Europea: in caso di trasferimento effettivo, non sarebbe più garantita la localizzazione esclusiva nell'area europea, né tutele locali equivalenti. Il GDPR non cessa automaticamente di applicarsi: eventuali trasferimenti richiedono le garanzie previste dalla normativa.",
  cancel: "Annulla",
  verifying: "Verifica in corso…",
  verify: "Verifica e continua",
  okNote: "Con OK salvi solo la preferenza; nessun trasferimento di dati viene avviato.",
  consent: "Sì, cambia server location",
};

const regionEn: DataRegionCopy = {
  needKeys: "First create your Master Password and mailbox keys.",
  verifyFailed: "Verification failed: incorrect Master Password, unreadable key or unavailable connection.",
  euTitle: "European Union (Recommended)",
  euDesc: "Default preference: datacenters in the European Union.",
  globalDesc: "Non-EU preference, only after explicit confirmation.",
  note: "This choice saves a preference on this device: it does not transfer data or change the current servers.",
  storageError: "Could not save the preference. Allow browser storage and try again.",
  confirmTitle: "Do you confirm you want to leave the European location?",
  verifyTitle: "Verify your Master Password",
  verifyDesc: "To switch from Europe to Global, enter your mailbox Master Password, not your sign-in password. Verification takes place only on this device and does not unlock your mailbox.",
  confirmDesc: "The Global preference includes datacenters outside the European Union: an actual transfer would no longer guarantee EU-only data residency or equivalent local protections. GDPR does not automatically stop applying: any transfer requires the safeguards prescribed by law.",
  cancel: "Cancel",
  verifying: "Verifying…",
  verify: "Verify and continue",
  okNote: "OK only saves your preference; no data transfer is initiated.",
  consent: "Yes, change server location",
};

/** Testi inglesi: base per le traduzioni. */
export const SECTIONS_BASE = { interop: interopEn, spamAi: SPAM_AI_TEXT.en, region: regionEn };

export const interopText = (lang: string): InteropCopy =>
  lang === "it" ? interopIt : getUiCopy(lang)?.interop ?? interopEn;

export const spamAiText = (lang: string): SpamAiCopy =>
  lang === "it" ? SPAM_AI_TEXT.it : getUiCopy(lang)?.spamAi ?? SPAM_AI_TEXT.en;

export const dataRegionText = (lang: string): DataRegionCopy =>
  lang === "it" ? regionIt : getUiCopy(lang)?.region ?? regionEn;
