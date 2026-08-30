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
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Legale"
      title="Informativa sulla privacy"
      intro="MAILCRIPTY è progettata per sapere il meno possibile su di te: i messaggi vengono cifrati sul tuo dispositivo prima di raggiungere i nostri server."
    >
      <LegalSection title="1. Titolare del trattamento">
        <p>
          Il titolare del trattamento è il gestore del servizio MAILCRIPTY, contattabile
          all'indirizzo <strong>support@mailcripty.app</strong> per qualsiasi richiesta relativa
          ai dati personali.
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
          (AES-256-GCM con scambio chiavi RSA-OAEP 2048) e per noi non sono decifrabili.
        </p>
      </LegalSection>

      <LegalSection title="3. Finalità e base giuridica">
        <p>
          Trattiamo i dati per erogare il servizio (esecuzione del contratto), garantire sicurezza
          e prevenzione degli abusi (legittimo interesse), adempiere a obblighi di legge e, previo
          consenso, mostrare pubblicità sui piani gratuiti.
        </p>
      </LegalSection>

      <LegalSection title="4. Conservazione">
        <p>
          I dati di account e i messaggi cifrati restano finché l'account è attivo. Alla
          cancellazione dell'account i messaggi e le chiavi associate vengono eliminati; i log
          tecnici di sicurezza sono conservati per un periodo limitato.
        </p>
      </LegalSection>

      <LegalSection title="5. Destinatari">
        <p>
          I dati sono ospitati presso fornitori di infrastruttura cloud che agiscono come
          responsabili del trattamento. Non vendiamo né cediamo dati personali a terzi.
        </p>
      </LegalSection>

      <LegalSection title="6. Diritti dell'interessato">
        <p>
          Puoi esercitare in ogni momento i diritti di accesso, rettifica, cancellazione,
          limitazione, portabilità e opposizione scrivendo a <strong>support@mailcripty.app</strong>,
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
