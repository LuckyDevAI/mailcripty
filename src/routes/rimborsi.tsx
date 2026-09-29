import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/layout/LegalPage";

export const Route = createFileRoute("/rimborsi")({
  head: () => ({
    meta: [
      { title: "Politica di rimborso — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Rimborso completo entro 14 giorni dall'acquisto dei piani Pro e Top di MAILCRIPTY, gestito da Paddle (Merchant of Record).",
      },
      { property: "og:title", content: "Politica di rimborso — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Come richiedere il rimborso di un abbonamento MAILCRIPTY entro 14 giorni.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RefundPage,
});

function RefundPage() {
  return (
    <LegalPage
      eyebrow="Legale"
      title="Politica di rimborso"
      intro="Se non sei soddisfatto del tuo abbonamento MAILCRIPTY, puoi chiedere il rimborso completo entro 14 giorni dall'acquisto."
    >
      <LegalSection title="1. Periodo di rimborso">
        <p>
          Offriamo una <strong>garanzia di rimborso di 14 giorni</strong> su tutti gli
          abbonamenti a pagamento (Pro e Top). Se per qualsiasi motivo non sei soddisfatto,
          puoi richiedere il rimborso completo entro 14 giorni dalla data dell'ordine, senza
          dover fornire alcuna motivazione.
        </p>
      </LegalSection>

      <LegalSection title="2. Come richiedere il rimborso">
        <p>
          I rimborsi sono elaborati dal nostro fornitore di pagamenti{" "}
          <strong>Paddle</strong>, che agisce come Merchant of Record per tutti gli ordini.
          Per richiedere un rimborso visita{" "}
          <a
            href="https://paddle.net"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            paddle.net
          </a>{" "}
          e inserisci l'email usata per l'acquisto, oppure scrivici a{" "}
          <strong>info@mailcripty.com</strong> indicando l'indirizzo dell'account e la data
          dell'ordine: inoltreremo noi la richiesta.
        </p>
      </LegalSection>

      <LegalSection title="3. Tempi e modalità">
        <p>
          Una volta approvata, la richiesta viene elaborata da Paddle e l'importo viene
          riaccreditato sullo stesso metodo di pagamento utilizzato per l'acquisto. I tempi
          di accredito effettivo dipendono dal circuito della carta o dal fornitore del
          metodo di pagamento.
        </p>
      </LegalSection>

      <LegalSection title="4. Cosa succede dopo il rimborso">
        <p>
          Al rimborso dell'abbonamento, l'account torna al piano Free (500 MB). I messaggi
          cifrati già presenti restano accessibili, ma se lo spazio occupato supera la quota
          Free l'invio di nuovi messaggi viene bloccato fino a liberazione di spazio.
        </p>
      </LegalSection>

      <LegalSection title="5. Rinnovi">
        <p>
          La garanzia di 14 giorni si applica anche ai rinnovi annuali: puoi chiedere il
          rimborso del rinnovo entro 14 giorni dalla data di addebito. Puoi disattivare il
          rinnovo automatico in qualsiasi momento dalla pagina delle fatture nel tuo account.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
