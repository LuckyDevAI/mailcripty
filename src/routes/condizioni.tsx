import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/layout/LegalPage";

export const Route = createFileRoute("/condizioni")({
  head: () => ({
    meta: [
      { title: "Condizioni di utilizzo e rimborsi — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Condizioni generali di utilizzo di MAILCRIPTY: account e Master Password, piani e pagamenti con Paddle, rimborsi entro 14 giorni, uso accettabile e responsabilità.",
      },
      { property: "og:title", content: "Condizioni di utilizzo e rimborsi — MAILCRIPTY" },
      {
        property: "og:description",
        content:
          "Le regole del servizio MAILCRIPTY: abbonamenti, pagamenti, rimborsi entro 14 giorni, uso accettabile e limiti di responsabilità.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://mailcripty.com/condizioni" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://mailcripty.com/condizioni" }],
  }),
  component: ConditionsPage,
});

function ConditionsPage() {
  return (
    <LegalPage pageKey="condizioni"
      eyebrow="Legale"
      title="Condizioni di utilizzo"
      intro="Le regole che accettano tutti gli utenti MAILCRIPTY: come funziona il servizio, chi gestisce i pagamenti, quando puoi essere rimborsato e quali comportamenti sono ammessi."
      updated="29 settembre 2026"
    >
      <LegalSection title="1. Chi siamo e cosa forniamo">
        <p>
          MAILCRIPTY è un servizio di posta elettronica cifrata end-to-end gestito da{" "}
          <strong>Algeri Luca</strong> (info@mailcripty.com). Forniamo una cassetta postale
          cifrata lato client per uso su desktop e web (Windows, macOS, Linux e app web): non
          esistono versioni per smartphone. Il servizio è disponibile nei piani Free, Pro, Top
          ed Enterprise descritti nella pagina dei piani.
        </p>
        <p>
          Iscrivendoti accetti queste condizioni, l&apos;
          <a href="/eula" className="text-primary underline">
            EULA
          </a>{" "}
          e l&apos;
          <a href="/privacy" className="text-primary underline">
            informativa privacy
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="2. Account e Master Password">
        <p>
          Sei responsabile di conservare la tua <strong>Master Password</strong>. La cifratura
          avviene nel tuo browser e le chiavi non ci vengono mai inviate: per questo{" "}
          <strong>non possiamo ripristinare l&apos;accesso</strong> né leggere i tuoi messaggi
          se smarrisci la Master Password. Le chiavi restano in memoria solo durante la
          sessione e vengono bloccate automaticamente ogni 3 ore.
        </p>
        <p>
          L&apos;account è personale: non cederlo a terzi e non usarlo per attività illecite.
        </p>
      </LegalSection>

      <LegalSection title="3. Abbonamenti, pagamenti e rinnovi">
        <p>
          I piani a pagamento (Pro, Top ed Enterprise) si acquistano online. I pagamenti sono
          gestiti da <strong>Paddle</strong>, che agisce come{" "}
          <strong>Merchant of Record</strong>: è Paddle a emettere fattura o ricevuta,
          applicare l&apos;imposta corretta e gestire i rimborsi. L&apos;accesso al piano
          resta attivo fino al termine del periodo pagato.
        </p>
        <p>
          Il rinnovo è automatico alla scadenza. Puoi disattivarlo in qualsiasi momento dalla
          pagina delle fatture del tuo account; in questo caso l&apos;accesso resta attivo
          fino alla fine del periodo già pagato. Durante la prova gratuita di 30 giorni puoi
          disdire senza alcun addebito: ti avvisiamo via email al 20° giorno.
        </p>
        <p>
          Prima dell&apos;acquisto dei piani Pro e Top ti chiediamo i dati fiscali e
          l&apos;indirizzo necessari a emettere fattura o ricevuta: sono trasmessi a Paddle e
          usati solo per quello.
        </p>
      </LegalSection>

      <LegalSection title="4. Rimborsi">
        <div id="rimborsi" />
        <p>
          Offriamo una <strong>garanzia di rimborso di 14 giorni</strong> su tutti gli
          abbonamenti a pagamento (Pro e Top). Se per qualsiasi motivo non sei soddisfatto,
          puoi richiedere il rimborso completo entro 14 giorni dalla data dell&apos;ordine,
          senza dover fornire alcuna motivazione. La stessa garanzia si applica ai rinnovi
          annuali: puoi chiedere il rimborso del rinnovo entro 14 giorni dalla data di
          addebito.
        </p>
        <p>
          I rimborsi sono elaborati da <strong>Paddle</strong>, il nostro fornitore di
          pagamenti. Per richiederne uno visita{" "}
          <a
            href="https://paddle.net"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            paddle.net
          </a>{" "}
          e inserisci l&apos;email usata per l&apos;acquisto, oppure scrivici a{" "}
          <strong>info@mailcripty.com</strong> indicando l&apos;indirizzo dell&apos;account e
          la data dell&apos;ordine: inoltreremo noi la richiesta.
        </p>
        <p>
          Una volta approvata, la richiesta viene elaborata da Paddle e l&apos;importo viene
          riaccreditato sullo stesso metodo di pagamento usato per l&apos;acquisto; i tempi
          di accredito dipendono dal circuito della carta o dal fornitore del metodo di
          pagamento. Dopo il rimborso l&apos;account torna al piano Free: i messaggi cifrati
          restano accessibili, ma se lo spazio occupato supera la quota Free l&apos;invio di
          nuovi messaggi viene bloccato finché non liberi spazio.
        </p>
      </LegalSection>

      <LegalSection title="5. Uso accettabile">
        <p>
          È vietato usare MAILCRIPTY per: spam o invii di massa non richiesti, phishing,
          distribuzione di malware, contenuto illecito o che viola diritti di terzi, tentativo
          di superare i limiti del piano o di compromettere il servizio. Possiamo limitare o
          sospendere gli account che violano queste regole, nei limiti consentiti dalla legge e
          nel rispetto della cifratura end-to-end (non leggiamo il contenuto dei messaggi).
        </p>
      </LegalSection>

      <LegalSection title="6. Disponibilità del servizio e modifiche">
        <p>
          Il servizio è fornito &quot;così com&apos;è&quot;, con un obiettivo di continuità il
          più possibile elevata ma senza garanzia di indisponibilità zero. Possiamo aggiornare
          funzioni, limiti e piani; per le modifiche sostanziali che ti riguardano avvisiamo
          via email o con un messaggio nell&apos;app. Se non le accetti, puoi chiedere il
          rimborso nei termini del punto 4 oppure passare al piano Free.
        </p>
      </LegalSection>

      <LegalSection title="7. Responsabilità">
        <p>
          Facciamo il possibile per proteggere i tuoi dati con cifratura end-to-end e
          architettura zero-knowledge. Non siamo responsabili per danni derivanti dalla perdita
          della Master Password, da accesso non autorizzato ottenuto tramite le tue
          credenziali, o da interruzioni di terzi (provider internet, infrastrutture cloud).
          La nostra responsabilità complessiva è limitata all&apos;importo pagato per il piano
          negli ultimi 12 mesi.
        </p>
      </LegalSection>

      <LegalSection title="8. Reclami, legge applicabile e contatti">
        <p>
          Per qualsiasi richiesta scrivi a <strong>info@mailcripty.com</strong> oppure usa il{" "}
          <a href="/contatti" className="text-primary underline">
            modulo di contatto
          </a>
          . Si applica la legge italiana e, per le controversie dei consumatori, resta fermo il
          diritto di ricorrere a un organismo di risoluzione alternativa delle controversie o
          alla piattaforma{" "}
          <a
            href="https://ec.europa.eu/consumers/odr"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            ODR
          </a>{" "}
          della Commissione europea.
        </p>
        <p>
          Vedi anche:{" "}
          <a href="/privacy" className="text-primary underline">
            Privacy
          </a>
          ,{" "}
          <a href="/gdpr" className="text-primary underline">
            GDPR europeo
          </a>
          ,{" "}
          <a href="/cookie" className="text-primary underline">
            Cookie
          </a>
          ,{" "}
          <a href="/eula" className="text-primary underline">
            EULA
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
