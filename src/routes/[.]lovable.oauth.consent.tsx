import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";
import { rememberNext } from "@/lib/mcp-return";

type OAuthResult = { data: any; error: { message: string } | null };
type OAuthApi = {
  getAuthorizationDetails(id: string): Promise<OAuthResult>;
  approveAuthorization(id: string): Promise<OAuthResult>;
  denyAuthorization(id: string): Promise<OAuthResult>;
};
const oauth = () => (supabase.auth as unknown as { oauth: OAuthApi }).oauth;

export const Route = createFileRoute("/.lovable/oauth/consent")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Autorizza un assistente — MAILCRIPTY" },
      { name: "description", content: "Consenti a un assistente AI di usare MAILCRIPTY con il tuo account." },
      { property: "og:title", content: "Autorizza un assistente — MAILCRIPTY" },
      { property: "og:description", content: "Pagina di consenso per collegare un assistente AI a MAILCRIPTY." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>) => ({
    authorization_id: typeof s["authorization_id"] === "string" ? s["authorization_id"] : "",
  }),
  beforeLoad: async ({ search, location }) => {
    if (!search.authorization_id) throw new Error("Richiesta di autorizzazione mancante");
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      rememberNext(location.pathname + location.searchStr);
      throw redirect({ to: "/login" });
    }
  },
  loader: async ({ location }) => {
    const id = new URLSearchParams(location.search).get("authorization_id")!;
    const { data, error } = await oauth().getAuthorizationDetails(id);
    if (error) throw new Error(error.message);
    const immediate = data?.redirect_url ?? data?.redirect_to;
    if (immediate && !data?.client) throw redirect({ href: immediate });
    return data;
  },
  component: Consent,
  errorComponent: ({ error }) => (
    <main className="mx-auto max-w-md p-8 text-center">
      Impossibile caricare questa richiesta: {String((error as Error)?.message ?? error)}
    </main>
  ),
});

function Consent() {
  const details = Route.useLoaderData();
  const { authorization_id } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = details?.client?.name ?? "un assistente";

  async function decide(approve: boolean) {
    setBusy(true);
    const { data, error } = approve
      ? await oauth().approveAuthorization(authorization_id)
      : await oauth().denyAuthorization(authorization_id);
    if (error) { setBusy(false); setError(error.message); return; }
    const target = data?.redirect_url ?? data?.redirect_to;
    if (!target) { setBusy(false); setError("Nessun indirizzo di ritorno ricevuto."); return; }
    window.location.href = target;
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-8 text-center">
      <Logo size={48} withWordmark />
      <h1 className="text-xl font-semibold">Collegare {name} al tuo account?</h1>
      <p className="text-sm text-muted-foreground">
        {name} potrà vedere i riepiloghi della posta (mai il contenuto cifrato) e leggere o aggiungere eventi del calendario, a tuo nome.
      </p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-3">
        <Button disabled={busy} onClick={() => decide(true)}>Autorizza</Button>
        <Button disabled={busy} variant="outline" onClick={() => decide(false)}>Rifiuta</Button>
      </div>
    </main>
  );
}
