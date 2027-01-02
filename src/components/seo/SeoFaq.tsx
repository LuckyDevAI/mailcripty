import { Link } from "@tanstack/react-router";

export type FaqItem = { q: string; a: string };

export const DESKTOP_FAQ: FaqItem[] = [
  { q: "L'app desktop di MailCripty è gratuita?", a: "Sì, il client desktop si scarica gratis per Windows, macOS e Linux. Usa lo stesso account del sito: prova gratuita di 30 giorni con 10 GB, poi Top (salvo disdetta), oppure Pro." },
  { q: "Le email restano cifrate anche sul computer?", a: "Sì. La cifratura end-to-end (AES-256-GCM e RSA-OAEP) avviene sul tuo dispositivo e le chiavi private restano protette dalla Master Password: il server non può leggere i messaggi." },
  { q: "Che differenza c'è tra app desktop e versione web?", a: "Le funzioni sono le stesse. L'app desktop si apre come un programma dedicato, senza schede del browser, ed è comoda per chi lavora tutto il giorno con la posta." },
  { q: "Perché il sistema avvisa che il pacchetto non è firmato?", a: "Alcuni pacchetti non hanno ancora un certificato del produttore. Controlla il codice SHA-256 indicato nella pagina prima di installare." },
];

export const PLANS_FAQ: FaqItem[] = [
  { q: "MailCripty è gratis per sempre?", a: "No. Puoi iniziare con una prova gratuita di 30 giorni (10 GB). Al 20° giorno ti mandiamo un'email: dopo 10 giorni parte il piano Top (15 GB) a 19,90 € all'anno, salvo disdetta." },
  { q: "Quanto costano Pro e Top?", a: "Top costa 19,90 € all'anno (15 GB, 4 alias) e Pro 39,70 € all'anno (40 GB, 10 alias), con rinnovo annuale salvo disdetta. Enterprise per aziende e studi è su preventivo." },
  { q: "Posso disdire quando voglio?", a: "Sì. Gestisci l'abbonamento dal tuo account e i pagamenti passano da Paddle, il rivenditore autorizzato. Le condizioni di rimborso sono nella pagina dedicata." },
  { q: "Tutti i piani hanno la cifratura end-to-end?", a: "Sì, anche il piano Free. Free e Top hanno allegati fino a 25 MB; Pro arriva a 100 MB tra utenti MailCripty e con link protetti, mentre verso provider esterni resta 25 MB." },
];

export const CONTACT_FAQ: FaqItem[] = [
  { q: "In quanto tempo risponde il team MailCripty?", a: "Di solito entro 24 ore, tramite il modulo di contatto." },
  { q: "Posso chiedere un piano Enterprise per la mia azienda?", a: "Sì. Indica nel modulo il numero di utenti e il dominio aziendale: prepariamo un preventivo con domini personalizzati e gestione dei membri." },
  { q: "Come segnalo una vulnerabilità di sicurezza?", a: "Usa il programma Bug bounty o il file security.txt del sito: ogni segnalazione viene valutata e, se confermata, corretta." },
];

export function SeoFaq({ items }: { items: FaqItem[] }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
  };
  return (
    <section lang="it" className="mx-auto mt-12 w-full max-w-3xl px-6">
      <h2 className="font-mono text-xl font-bold tracking-tight">Domande frequenti</h2>
      <div className="mt-4 space-y-4">
        {items.map((i) => (
          <div key={i.q} className="panel p-4">
            <h3 className="font-semibold">{i.q}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{i.a}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        Approfondisci: <Link to="/sicurezza" className="underline">Sicurezza</Link> ·{" "}
        <Link to="/piani" className="underline">Piani</Link> ·{" "}
        <Link to="/professionisti" className="underline">Professionisti</Link> ·{" "}
        <Link to="/blog" className="underline">Blog</Link> ·{" "}
        <Link to="/login" className="underline">Accedi</Link>
      </p>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </section>
  );
}
