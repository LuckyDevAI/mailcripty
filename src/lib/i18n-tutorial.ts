import { getLocale } from "@/lib/i18n/locale-store";
import { getUiCopy } from "@/lib/ui-copy";
type Page = { eyebrow: string; title: string; text: string; points: readonly [string, string, string]; badge: string };
type TutorialCopy = {
  heading: string; intro: string; skip: string; later: string; prev: string; next: string; finish: string;
  pageOf: (n: number, total: number) => string; goTo: (n: number) => string; openSettings: string; footer: string;
  metaTitle: string; metaDesc: string; pages: readonly [Page, Page, Page, Page, Page, Page];
};

const it: TutorialCopy = {
  heading: "Guida rapida al primo avvio",
  intro: "Sei pagine illustrate per conoscere MailCripty in due minuti.",
  skip: "Salta",
  later: "Ricordamelo più tardi",
  prev: "Pagina precedente",
  next: "Prossima pagina",
  finish: "Fine",
  pageOf: (n, total) => `${n} di ${total}`,
  goTo: (n) => `Vai alla pagina ${n}`,
  openSettings: "Apri Impostazioni",
  footer: "Tutorial",
  metaTitle: "Tutorial MailCripty — guida illustrata alla posta cifrata",
  metaDesc: "Guida illustrata in 6 pagine: cifratura end-to-end, Master Password e Recovery Kit, indirizzi .com e .eu, posta protetta verso l'esterno, chat cifrata e impostazioni.",
  pages: [
    { eyebrow: "Cifratura", title: "I tuoi messaggi li leggi solo tu", text: "Tra utenti MailCripty il messaggio viene cifrato sul tuo dispositivo prima di partire e si riapre solo su quello del destinatario.", points: ["Cifratura end-to-end AES-256-GCM e RSA-OAEP", "Ogni busta è legata alla chiave del destinatario", "Sui nostri server arriva solo testo cifrato"], badge: "End-to-end · Zero-knowledge" },
    { eyebrow: "Le tue chiavi", title: "Master Password e Recovery Kit", text: "La Master Password apre la tua cassetta ed è diversa dalla password di accesso. Noi non la conosciamo e non possiamo recuperarla.", points: ["Sceglila lunga: Argon2id rallenta chi prova a indovinarla", "Scarica il Recovery Kit e conservalo offline", "Senza Master Password né Kit la posta resta illeggibile"], badge: "Solo tu possiedi la chiave" },
    { eyebrow: "Indirizzi", title: "Un account, due domini e gli alias", text: "La stessa casella riceve sia su @mailcripty.com sia su @mailcripty.eu. Con gli alias dai un indirizzo diverso a ogni servizio.", points: ["Scegli quale dominio mostrare ai contatti", "Alias inclusi: 4 con Pro, 10 con Top", "Un alias si disattiva senza cambiare casella"], badge: ".com + .eu · Alias" },
    { eyebrow: "Verso l'esterno", title: "Posta protetta anche per chi non usa MailCripty", text: "Chi ha Gmail, Outlook o altro riceve un link a una cassetta sicura: lì legge il messaggio e ti risponde in modo cifrato.", points: ["Il link ha una scadenza decisa da te", "Puoi proteggerlo con una password", "L'invio non cifrato chiede sempre conferma"], badge: "Link protetto a scadenza" },
    { eyebrow: "Chat", title: "Chat riservata cifrata end-to-end", text: "Per le conversazioni veloci c'è la chat cifrata, inclusa nei piani Pro, Top ed Enterprise.", points: ["Messaggi cifrati sul dispositivo", "Timer di autodistruzione da 1 ora a 1 anno", "Puoi anche non impostare alcun timer"], badge: "Timer da 1 ora a 1 anno" },
    { eyebrow: "Impostazioni", title: "La schermata Impostazioni", text: "In un'unica pagina trovi account, aspetto e sicurezza. Tutto si può cambiare in qualsiasi momento.", points: ["Tema, lingua, verifica a due fattori e antispam", "Immagini esterne bloccate per ogni mittente nuovo", "Datacenter UE predefinito: per cambiarlo serve la Master Password"], badge: "Personalizzazione · Datacenter UE" },
  ],
};

const en: TutorialCopy = {
  heading: "Quick start guide",
  intro: "Six illustrated pages to get to know MailCripty in two minutes.",
  skip: "Skip",
  later: "Remind me later",
  prev: "Previous page",
  next: "Next page",
  finish: "Done",
  pageOf: (n, total) => `${n} of ${total}`,
  goTo: (n) => `Go to page ${n}`,
  openSettings: "Open Settings",
  footer: "Tutorial",
  metaTitle: "MailCripty tutorial — illustrated guide to encrypted Email",
  metaDesc: "A 6-page illustrated guide: end-to-end encryption, Master Password and Recovery Kit, .com and .eu addresses, protected mail to outside recipients, encrypted chat and settings.",
  pages: [
    { eyebrow: "Encryption", title: "Only you can read your messages", text: "Between MailCripty users a message is encrypted on your device before it leaves and opens only on the recipient's device.", points: ["End-to-end encryption with AES-256-GCM and RSA-OAEP", "Each envelope is bound to the recipient's key", "Our servers only ever receive ciphertext"], badge: "End-to-end · Zero-knowledge" },
    { eyebrow: "Your keys", title: "Master Password and Recovery Kit", text: "The Master Password opens your mailbox and is separate from your sign-in password. We do not know it and cannot recover it.", points: ["Make it long: Argon2id slows down anyone trying to guess it", "Download the Recovery Kit and keep it offline", "Without the Master Password or the Kit your mail stays unreadable"], badge: "Only you hold the key" },
    { eyebrow: "Addresses", title: "One account, two domains and aliases", text: "The same mailbox receives at both @mailcripty.com and @mailcripty.eu. Aliases let you give each service a different address.", points: ["Choose which domain your contacts see", "Aliases included: 4 with Pro, 10 with Top", "Turn an alias off without changing mailbox"], badge: ".com + .eu · Aliases" },
    { eyebrow: "Outside recipients", title: "Protected mail for people not on MailCripty", text: "Anyone on Gmail, Outlook or elsewhere gets a link to a secure box where they read the message and reply with encryption.", points: ["The link expires when you decide", "You can protect it with a password", "Unencrypted sending always asks for confirmation"], badge: "Protected expiring link" },
    { eyebrow: "Chat", title: "Private end-to-end encrypted chat", text: "For quick conversations there is encrypted chat, included in the Pro, Top and Enterprise plans.", points: ["Messages encrypted on your device", "Self-destruct timer from 1 hour to 1 year", "Or set no timer at all"], badge: "Timer from 1 hour to 1 year" },
    { eyebrow: "Settings", title: "The Settings screen", text: "One page holds account, appearance and security. Everything can be changed at any time.", points: ["Theme, language, two-factor verification and spam filter", "Remote images blocked for every new sender", "EU datacenter by default: changing it needs the Master Password"], badge: "Personalisation · EU datacenter" },
  ],
};

const fill = (template: string, vars: Record<string, number>) =>
  template.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ""));

export function tutorialText(lang: string): TutorialCopy {
  if (lang === "it") return it;
  const extra = getLocale(lang)?.tutorial ?? getUiCopy(lang)?.tutorial;
  if (!extra || extra.pages.length !== en.pages.length) return en;
  return {
    ...extra,
    pageOf: (n, total) => fill(extra.pageOf, { n, total }),
    goTo: (n) => fill(extra.goTo, { n }),
    pages: extra.pages as unknown as TutorialCopy["pages"],
  };
}
