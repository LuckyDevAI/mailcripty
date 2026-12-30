import { createFileRoute, useRouter } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/layout/LegalPage";
import { Button } from "@/components/ui/button";
import { getWarrantCanary } from "@/lib/warrant-canary.functions";
import { italianDate, publicKeyPem } from "@/lib/warrant-canary";

const TITLE = "Warrant Canary — MAILCRIPTY";
const DESC =
  "Dichiarazione periodica di MAILCRIPTY sull'assenza di ordini segreti, richieste di backdoor o consegne massive di dati. Ultimo aggiornamento e prossima scadenza.";
const URL = "https://mailcripty.com/warrant-canary";

export const Route = createFileRoute("/warrant-canary")({
  loader: () => getWarrantCanary(),
  head: ({ loaderData }) => ({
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
          "@type": "TechArticle",
          headline: TITLE,
          description: DESC,
          url: URL,
          inLanguage: "it",
          ...(loaderData ? { dateModified: loaderData.issuedOn } : {}),
          author: { "@type": "Organization", name: "MAILCRIPTY" },
          publisher: { "@type": "Organization", name: "MAILCRIPTY" },
        }),
      },
    ],
  }),
  component: WarrantCanaryPage,
  errorComponent: CanaryUnavailable,
  notFoundComponent: CanaryUnavailable,
});

const CODE = "overflow-x-auto whitespace-pre-wrap break-all rounded-md border border-border bg-surface p-3 font-mono text-xs text-foreground";

function CanaryUnavailable() {
  const router = useRouter();
  return (
    <LegalPage
      eyebrow="Trasparenza"
      title="Warrant Canary"
      intro="La dichiarazione non è leggibile in questo momento per un problema tecnico."
      updated="non disponibile"
    >
      <Button variant="outline" onClick={() => void router.invalidate()}>
        Riprova
      </Button>
    </LegalPage>
  );
}

function WarrantCanaryPage() {
  const canary = Route.useLoaderData();
  const issued = italianDate(canary.issuedOn);
  const expires = italianDate(canary.expiresOn);
  return (
    <LegalPage
      eyebrow="Trasparenza"
      title="Warrant Canary"
      intro="Dichiarazione periodica sull'assenza di ordini segreti o richieste occulte di accesso ai dati."
      updated={issued}
    >
      {canary.overdue && (
        <div role="alert" className="rounded-lg border-2 border-destructive bg-destructive/10 p-5">
          <p className="text-lg font-semibold text-destructive">
            Dichiarazione non rinnovata entro la data prevista
          </p>
          <p className="mt-2 text-sm text-foreground">
            Il rinnovo era previsto entro il {expires}. Quanto segue vale solo alla data del {issued}.
          </p>
        </div>
      )}

      <LegalSection title="1. Dichiarazione">
        <p>
          Alla data del <strong>{issued}</strong>, MAILCRIPTY dichiara che:
        </p>
        <ul className="ml-5 list-disc space-y-2">
          {canary.statements.map((statement, i) => (
            <li key={statement}>
              {statement}
              {i === canary.statements.length - 1 ? "." : ";"}
            </li>
          ))}
        </ul>
        <p>
          Prossima scadenza: <strong>{expires}</strong>.
        </p>
      </LegalSection>

      <LegalSection title="2. Come leggere questa pagina">
        <p>
          Questa dichiarazione viene rinnovata con cadenza mensile. Se la pagina non viene
          aggiornata entro la data prevista, oppure una delle affermazioni sopra viene rimossa,
          l'assenza stessa va interpretata come un segnale: potrebbe indicare che non siamo
          giuridicamente liberi di dichiarare il contrario.
        </p>
      </LegalSection>

      <LegalSection title="3. Cosa possiamo comunque consegnare">
        <p>
          Anche in presenza di un ordine valido dell'autorità competente, non possiamo consegnare il
          contenuto dei messaggi: è cifrato end-to-end e la chiave non è in nostro possesso. Ciò che
          tecnicamente esiste sono i metadati di consegna descritti nella pagina{" "}
          <a href="/trasparenza" className="text-primary hover:underline">
            Trasparenza
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="4. Richieste delle autorità">
        <p>
          Rispondiamo esclusivamente a richieste provenienti da autorità competenti secondo la legge
          applicabile e, dove non ci sia un divieto di legge, informiamo l'utente interessato. Le
          richieste vanno inviate a{" "}
          <a href="mailto:info@mailcripty.com" className="text-primary hover:underline">
            info@mailcripty.com
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="5. Firma e verifica">
        {canary.signature ? (
          <>
            <p>Firma Ed25519 della dichiarazione, in base64:</p>
            <pre className={CODE}>{canary.signature}</pre>
          </>
        ) : (
          <p>Questa dichiarazione è precedente all'introduzione delle firme e non è firmata.</p>
        )}
        {canary.publicKey ? (
          <>
            <p>
              Chiave pubblica, disponibile anche in{" "}
              <a href="/canary.pub" className="text-primary hover:underline">canary.pub</a>:
            </p>
            <pre className={CODE}>{publicKeyPem(canary.publicKey)}</pre>
          </>
        ) : (
          <p>La chiave pubblica non è ancora stata pubblicata.</p>
        )}
        {canary.signature && canary.publicKey && (
          <>
            <p>Per verificare la firma con OpenSSL 3:</p>
            <pre className={CODE}>{`curl -sO https://mailcripty.com/canary.pub
curl -sO https://mailcripty.com/canary.txt
printf '%s' '${canary.signature}' | openssl base64 -d -A > canary.sig
openssl pkeyutl -verify -pubin -inkey canary.pub -rawin -in canary.txt -sigfile canary.sig`}</pre>
          </>
        )}
        <p>
          Gli stessi dati in formato leggibile dalle macchine:{" "}
          <a href="/canary.json" className="text-primary hover:underline">canary.json</a>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
