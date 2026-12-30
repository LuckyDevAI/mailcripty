import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/layout/LegalPage";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Informativa privacy — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Come MAILCRIPTY tratta i dati: architettura zero-knowledge, chiavi che restano sul dispositivo e server che conserva solo blob cifrati.",
      },
      { property: "og:title", content: "Informativa privacy — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Trattamento dei dati, base giuridica, conservazione e diritti dell'interessato.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://mailcripty.com/privacy" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://mailcripty.com/privacy" }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage pageKey="privacy"
      eyebrow="Legale"
      title="Informativa sulla privacy"
      updated="29 dicembre 2026"
      intro="MAILCRIPTY è progettata per sapere il meno possibile su di te: i messaggi vengono cifrati sul tuo dispositivo prima di raggiungere i nostri server."
    >
      <LegalSection title="1. Titolare del trattamento">
        <p>
          Il titolare del trattamento è <strong>Algeri Luca</strong>, gestore del servizio
          MAILCRIPTY (mailcripty.com), contattabile all'indirizzo{" "}
          <strong>info@mailcripty.com</strong> per qualsiasi richiesta relativa ai dati
          personali.
        </p>
      </LegalSection>

      <LegalSection title="2. Dati trattati">
        <p>
          <strong>Dati di account:</strong> indirizzo email, identificativo utente, data di
          registrazione, piano attivo ed eventuale ruolo amministrativo.
        </p>
        <p>
          <strong>Dati tecnici:</strong> chiave pubblica, chiave privata cifrata (illeggibile per
          noi), metadati minimi dei messaggi (mittente, destinatario, data, dimensione del blob).
        </p>
        <p>
          <strong>Contenuti:</strong> oggetto e corpo dei messaggi sono cifrati end-to-end
          (AES-256-GCM con scambio chiavi RSA-OAEP 2048 e, tra account aggiornati, ML-KEM-768) e per noi non sono decifrabili.
        </p>
      </LegalSection>

      <LegalSection title="3. Finalità e base giuridica">
        <p>
          Trattiamo i dati per erogare il servizio (esecuzione del contratto), garantire sicurezza
          e prevenzione degli abusi (legittimo interesse), adempiere a obblighi di legge. Non
          mostriamo pubblicità.
        </p>
      </LegalSection>

      <LegalSection title="4. Conservazione">
        <p>
          I dati di account e i messaggi cifrati restano finché l'account è attivo. Alla
          cancellazione dell'account la tua casella di posta e le chiavi associate vengono
          eliminate; i log tecnici di sicurezza sono conservati per un periodo limitato.
        </p>
        <p>
          <strong>Email interne già consegnate:</strong> se elimini l'account, le email che hai
          inviato ad altri utenti MailCripty restano nella casella di chi le ha ricevute, con gli
          allegati, il tuo indirizzo, la data e il contenuto, finché il destinatario non le elimina.
          La tua copia e il collegamento al tuo account vengono rimossi. La base giuridica è il
          legittimo interesse del destinatario a conservare la propria corrispondenza; puoi opporti
          come indicato nella sezione 6. Le email non ancora partite vengono eliminate.
        </p>
      </LegalSection>

      <LegalSection title="5. Destinatari">
        <p>
          I dati sono ospitati presso fornitori di infrastruttura cloud che agiscono come
          responsabili del trattamento. Non vendiamo né cediamo dati personali a terzi.
        </p>
        <p>
          <strong>Controllo AI dello spam (facoltativo):</strong> è spento finché non lo attivi nelle impostazioni del Filtro antispam. Se dai il consenso, mittente, oggetto e testo delle email esterne in arrivo non già riconosciute come spam, e il testo di quelle che segnali come spam, vengono inviati a modelli di <strong>OpenAI</strong> e <strong>Google</strong> tramite <strong>Lovable</strong>. Per riconoscere campagne simili conserviamo un estratto delle email classificate come spam, cancellato dopo 180 giorni senza nuovi riscontri. Le email cifrate tra account MailCripty sono escluse. Negli alias condivisi serve il consenso di tutti i partecipanti. La base giuridica è il tuo consenso, che puoi revocare in ogni momento dalle stesse impostazioni.
        </p>
        <p>
          Per la vendita degli abbonamenti a pagamento ci avvaliamo di{" "}
          <strong>Paddle.com Market Ltd</strong> (<strong>Paddle</strong>), che agisce come
          Merchant of Record: gestisce ordini, pagamenti, imposte, fatturazione ed eventuali
          rimborsi. A Paddle vengono trasmessi i dati necessari all'acquisto (email, dati
          fiscali e di fatturazione, dettagli del pagamento); MailCripty non vede né conserva
          i dati della tua carta. Ulteriori destinatari possono essere consulenti
          professionali (legali, contabili) e autorità competenti, ove richiesto dalla legge.
        </p>
      </LegalSection>

      <LegalSection title="6. Diritti dell'interessato">
        <p>
          Puoi esercitare in ogni momento i diritti di accesso, rettifica, cancellazione,
          limitazione, portabilità e opposizione scrivendo a <strong>info@mailcripty.com</strong>,
          oltre al diritto di reclamo all'autorità di controllo competente.
        </p>
      </LegalSection>

      <LegalSection title="7. Perdita della Master Password">
        <p>
          La Master Password non è nota al servizio: se la perdi, la chiave privata non è
          recuperabile e i messaggi già ricevuti restano permanentemente illeggibili. È una
          conseguenza diretta dell'architettura zero-knowledge.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
