import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/layout/LegalPage";

export const Route = createFileRoute("/eula")({
  head: () => ({
    meta: [
      { title: "EULA — Licenza d'uso MAILCRIPTY" },
      {
        name: "description",
        content:
          "Contratto di licenza con l'utente finale di MAILCRIPTY: uso consentito, account, piani a pagamento, app desktop e limitazioni di responsabilità.",
      },
      { property: "og:title", content: "EULA — Licenza d'uso MAILCRIPTY" },
      {
        property: "og:description",
        content: "Termini di licenza per il servizio web e l'app desktop MAILCRIPTY.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://mailcripty.com/eula" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://mailcripty.com/eula" }],
  }),
  component: EulaPage,
});

function EulaPage() {
  return (
    <LegalPage pageKey="eula"
      eyebrow="Legale"
      title="EULA — Contratto di licenza con l'utente finale"
      intro="Utilizzando MAILCRIPTY, via web o tramite l'app desktop, accetti i termini che seguono."
    >
      <LegalSection title="1. Licenza e parti del contratto">
        <p>
          Il presente contratto è stipulato tra te e <strong>Algeri Luca</strong>, titolare e
          fornitore del servizio MAILCRIPTY (mailcripty.com). Ti viene concessa una licenza
          personale, non esclusiva, non trasferibile e revocabile per usare MAILCRIPTY e la
          relativa app desktop secondo il piano attivo. Il software resta di proprietà di
          Algeri Luca.
        </p>
      </LegalSection>

      <LegalSection title="2. Account e credenziali">
        <p>
          Sei responsabile della riservatezza delle credenziali e della Master Password. Il servizio
          non conosce la Master Password e non può recuperarla né decifrare i tuoi messaggi.
        </p>
      </LegalSection>

      <LegalSection title="3. Uso consentito">
        <p>
          È vietato usare il servizio per attività illecite, invio di spam o malware, tentativi di
          accesso non autorizzato, reverse engineering delle protezioni o rivendita non autorizzata
          del servizio.
        </p>
      </LegalSection>

      <LegalSection title="4. Piani e pagamenti">
        <p>
          I nuovi account iniziano con una prova gratuita di 30 giorni con 10 GB di spazio
          cifrato; è richiesto un metodo di pagamento. Al 20° giorno inviamo un promemoria via
          email; al 30° giorno, salvo disdetta, parte automaticamente il piano Pro. I piani Pro (15 GB, 19,99 €/anno) e Top (40 GB,
          39,99 €/anno) hanno durata annuale. Al superamento della quota l'invio di nuovi messaggi
          viene bloccato fino a liberazione di spazio o passaggio a un piano superiore.
        </p>
        <p>
          Il nostro processo di ordine è gestito dal nostro rivenditore online{" "}
          <strong>Paddle.com</strong>. Paddle.com è il <strong>Merchant of Record</strong> per
          tutti i nostri ordini: Paddle fornisce tutta l'assistenza clienti relativa agli
          acquisti e gestisce i resi e i rimborsi. Per pagamenti, fatturazione, imposte,
          cancellazione e rimborsi si applicano i{" "}
          <a
            href="https://www.paddle.com/legal/checkout-buyer-terms"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            Termini per l'acquirente di Paddle
          </a>
          . Per la politica di rimborso consulta la sezione{" "}
          <a href="/condizioni#rimborsi" className="text-primary underline">
            Rimborsi
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="5. App desktop e aggiornamenti">
        <p>
          L'app desktop è un guscio nativo che carica il servizio MAILCRIPTY. Può verificare
          automaticamente la disponibilità di nuove versioni e proporne il download. I pacchetti
          non firmati possono generare avvisi del sistema operativo al primo avvio.
        </p>
      </LegalSection>

      <LegalSection title="6. Garanzie e responsabilità">
        <p>
          Il servizio è fornito "così com'è", senza garanzia di disponibilità ininterrotta. Nei
          limiti consentiti dalla legge, il titolare non risponde di perdite di dati derivanti dallo
          smarrimento della Master Password o da un uso improprio del servizio. Restano impregiudicati
          i diritti inderogabili riconosciuti ai consumatori dell'Unione europea.
        </p>
      </LegalSection>

      <LegalSection title="7. Risoluzione e legge applicabile">
        <p>
          La licenza cessa con la cancellazione dell'account o in caso di violazione dei presenti
          termini. Il contratto è regolato dalla legge italiana, con foro competente quello del
          consumatore ove applicabile.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
