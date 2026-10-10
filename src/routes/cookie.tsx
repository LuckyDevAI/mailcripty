import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/layout/LegalPage";

export const Route = createFileRoute("/cookie")({
  head: () => ({
    meta: [
      { title: "Cookie policy — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Quali cookie e tecnologie di archiviazione locale usa MAILCRIPTY: tecnici, di sessione e pubblicitari sui piani gratuiti.",
      },
      { property: "og:title", content: "Cookie policy — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Cookie tecnici, archiviazione locale delle chiavi e pubblicità sui piani gratuiti.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CookiePage,
});

function CookiePage() {
  return (
    <LegalPage pageKey="cookie"
      eyebrow="Legale"
      title="Cookie policy"
      intro="Usiamo il minimo indispensabile: cookie tecnici per tenerti connesso e archiviazione locale per le chiavi crittografiche."
    >
      <LegalSection title="1. Cookie tecnici (necessari)">
        <p>
          Servono per l'autenticazione, il mantenimento della sessione e la sicurezza delle
          richieste. Senza questi cookie il servizio non può funzionare, quindi non richiedono
          consenso.
        </p>
      </LegalSection>

      <LegalSection title="2. Archiviazione locale (localStorage / IndexedDB)">
        <p>
          Il browser conserva in locale il token di sessione e la chiave privata cifrata,
          necessari per aprire la cassetta postale. Questi dati non vengono mai inviati in chiaro ai
          nostri server.
        </p>
      </LegalSection>

      <LegalSection title="3. Cookie pubblicitari (piani gratuiti)">
        <p>
          Sugli account anonimi e Free possono essere impostati cookie di terze parti da circuiti
          pubblicitari per la misurazione e la personalizzazione degli annunci. Sui piani Pro e Top
          la pubblicità è disattivata e questi cookie non vengono caricati.
        </p>
      </LegalSection>

      <LegalSection title="4. Gestione delle preferenze">
        <p>
          Puoi bloccare o eliminare i cookie dalle impostazioni del browser. La disattivazione dei
          cookie tecnici comporta l'impossibilità di accedere all'account. Il consenso alla
          pubblicità può essere revocato in qualsiasi momento passando a un piano senza annunci o
          modificando le impostazioni del browser.
        </p>
      </LegalSection>

      <LegalSection title="5. App desktop">
        <p>
          L'app desktop utilizza la stessa sessione persistente del sito, memorizzata localmente
          sul computer e mai condivisa con altre applicazioni.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
