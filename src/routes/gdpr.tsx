import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/layout/LegalPage";

export const Route = createFileRoute("/gdpr")({
  head: () => ({
    meta: [
      { title: "Conformità GDPR — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Conformità al Regolamento europeo 2016/679: basi giuridiche, diritti degli interessati, trasferimenti e misure di sicurezza di MAILCRIPTY.",
      },
      { property: "og:title", content: "Conformità GDPR — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Come MAILCRIPTY rispetta il GDPR europeo: minimizzazione, cifratura e diritti degli utenti.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://mailcripty.com/gdpr" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://mailcripty.com/gdpr" }],
  }),
  component: GdprPage,
});

function GdprPage() {
  return (
    <LegalPage pageKey="gdpr"
      eyebrow="Legale"
      title="Conformità GDPR (UE 2016/679)"
      intro="MAILCRIPTY applica per progettazione i principi di minimizzazione e protezione dei dati: la cifratura end-to-end rende i contenuti inaccessibili anche a noi."
    >
      <LegalSection title="1. Privacy by design e by default">
        <p>
          Le chiavi crittografiche sono generate nel browser dell'utente; il server riceve solo
          testo cifrato. Nessuna funzione richiede la trasmissione di contenuti in chiaro.
        </p>
      </LegalSection>

      <LegalSection title="2. Basi giuridiche (art. 6)">
        <p>
          Esecuzione del contratto per l'erogazione del servizio, legittimo interesse per sicurezza
          e antiabuso, consenso per le statistiche facoltative e obbligo legale per gli adempimenti
          fiscali sui piani a pagamento.
        </p>
      </LegalSection>

      <LegalSection title="3. Diritti degli interessati (artt. 15-22)">
        <p>
          Accesso, rettifica, cancellazione (diritto all'oblio), limitazione, portabilità,
          opposizione e diritto a non essere sottoposti a decisioni automatizzate. Le richieste
          vanno inviate a <strong>info@mailcripty.com</strong> e ricevono riscontro entro 30
          giorni.
        </p>
      </LegalSection>

      <LegalSection title="4. Trasferimenti extra-UE">
        <p>
          Qualora i fornitori di infrastruttura trattino dati fuori dallo Spazio Economico Europeo,
          il trasferimento avviene sulla base di clausole contrattuali standard della Commissione
          europea; i contenuti restano comunque cifrati end-to-end.
        </p>
      </LegalSection>

      <LegalSection title="5. Misure di sicurezza (art. 32)">
        <p>
          AES-256-GCM per i contenuti, RSA-OAEP 2048 per lo scambio delle chiavi, affiancato da ML-KEM-768 tra account aggiornati, Argon2id (64 MiB,
          3 passate) per la Master Password, isolamento dei dati per utente tramite policy di
          sicurezza a livello di riga e trasporto sempre in TLS.
        </p>
      </LegalSection>

      <LegalSection title="6. Violazioni dei dati (artt. 33-34)">
        <p>
          In caso di violazione che comporti un rischio per i diritti degli interessati, la
          notifica all'autorità di controllo avviene entro 72 ore e gli utenti coinvolti vengono
          informati senza ingiustificato ritardo.
        </p>
      </LegalSection>

      <LegalSection title="7. Reclami">
        <p>
          Ogni interessato può proporre reclamo all'autorità di controllo del proprio Stato membro,
          in Italia il Garante per la protezione dei dati personali.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
