import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/layout/LegalPage";

const TITLE = "Interoperabilità della posta cifrata — MailCripty";
const DESC =
  "Con chi MailCripty scambia email cifrate: posta esterna, link protetti, standard OpenPGP, WKD, MTA-STS e norme europee eIDAS 2.0, REM ed ENISA. Cosa funziona oggi e cosa arriva.";
const URL = "https://mailcripty.com/interoperabilita";

const FAQ: [string, string][] = [
  ["MailCripty è interoperabile con Gmail e Outlook?", "Sì per la posta ordinaria: invii e ricevi normalmente. Per i contenuti riservati puoi inviare un messaggio protetto tramite link e codice separato, valido 30 giorni, a cui il destinatario può rispondere in modo cifrato."],
  ["Posso scambiare email cifrate OpenPGP con Proton, Thunderbird o Mailbox.org?", "Non ancora. Abbiamo predisposto la rubrica pubblica delle chiavi (WKD) e le regole di trasporto sicuro (MTA-STS); la creazione della chiave OpenPGP e la cifratura automatica sono i prossimi passi."],
  ["Funziona sia su mailcripty.eu sia su mailcripty.com?", "Sì. Le due edizioni condividono gli account: ogni indirizzo ha il gemello sull'altro dominio e gli standard di interoperabilità valgono per entrambi."],
  ["La posta esterna ricevuta è cifrata end-to-end?", "No: le email ordinarie che arrivano da fuori conservano oggetto e testo come li ha inviati il mittente. La cifratura end-to-end completa vale tra utenti MailCripty e, in futuro, con chi usa OpenPGP."],
];

export const Route = createFileRoute("/interoperabilita")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "article" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
        }),
      },
    ],
  }),
  component: InteropPage,
});

const ROWS: [string, string][] = [
  ["Email ordinarie con Gmail, Outlook e altri provider", "Sì"],
  ["Messaggio protetto a chi non usa MailCripty (link + codice)", "Sì"],
  ["Risposta cifrata dal link protetto", "Sì"],
  ["Cifratura end-to-end tra utenti MailCripty", "Sì"],
  ["Allegati nei messaggi protetti verso l'esterno", "Non ancora"],
  ["Email cifrate OpenPGP (Proton, Thunderbird, Mailbox.org)", "In arrivo"],
  ["S/MIME", "Non previsto a breve"],
  ["Rubrica pubblica chiavi WKD", "Predisposta"],
  ["Trasporto sicuro MTA-STS", "Predisposto (modalità test)"],
];

function InteropPage() {
  return (
    <LegalPage
      eyebrow="Interoperabilità"
      title="Con chi scambiamo posta cifrata"
      intro="MailCripty parla con tutta la posta del mondo e scambia contenuti cifrati con chi usa gli stessi standard aperti. Qui trovi cosa funziona oggi, cosa stiamo costruendo e quali norme europee seguiamo."
      updated="15/11/2026"
    >
      <LegalSection title="Cosa funziona oggi">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-left text-sm">
            <tbody>
              {ROWS.map(([a, b]) => (
                <tr key={a} className="border-b border-border/60">
                  <td className="py-2 pr-4 text-foreground">{a}</td>
                  <td className="py-2 pr-4 text-primary">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </LegalSection>

      <LegalSection title="Gli standard aperti che adottiamo">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong className="text-foreground">OpenPGP (RFC 9580):</strong> il formato aperto per email cifrate, usato da Proton, Thunderbird e Mailbox.org.</li>
          <li><strong className="text-foreground">WKD (Web Key Directory):</strong> permette agli altri servizi di trovare da soli la chiave pubblica di un indirizzo @mailcripty.eu o @mailcripty.com.</li>
          <li><strong className="text-foreground">MTA-STS (RFC 8461) e TLS-RPT:</strong> obbligano i server di posta a usare connessioni cifrate e verificate.</li>
          <li><strong className="text-foreground">DANE (RFC 7672):</strong> previsto quando il DNS del dominio supporterà DNSSEC.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Norme europee">
        <p><strong className="text-foreground">eIDAS 2.0 (UE 2024/1183) e REM:</strong> l'Unione Europea non impone un protocollo unico per la posta comune, ma definisce la Posta Elettronica Raccomandata Qualificata tramite lo standard ETSI EN 319 532 (in Italia l'evoluzione della PEC). Regola l'interoperabilità certificata tra gestori, l'identità tramite EUDI Wallet e la validità legale della trasmissione.</p>
        <p><strong className="text-foreground">AI Act (UE 2024/1689):</strong> non usiamo i contenuti della posta per addestrare modelli di intelligenza artificiale e dichiariamo dove impieghiamo sistemi automatici. I dettagli sono nella pagina <Link to="/trasparenza" className="underline">Trasparenza</Link>.</p>
        <p><strong className="text-foreground">ENISA, BSI e ACN:</strong> per l'email cifrata end-to-end su SMTP raccomandano due standard aperti, OpenPGP e S/MIME (RFC 8551), insieme a DANE e MTA-STS per il trasporto.</p>
      </LegalSection>

      <LegalSection title="Domande frequenti">
        {FAQ.map(([q, a]) => (
          <div key={q}>
            <h3 className="font-semibold text-foreground">{q}</h3>
            <p className="mt-1">{a}</p>
          </div>
        ))}
        <p>
          Vedi anche <Link to="/sicurezza" className="underline">Sicurezza</Link> e{" "}
          <Link to="/piani" className="underline">Piani e prezzi</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
