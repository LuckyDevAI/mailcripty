import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/brand/Logo";
import { mfaPending } from "@/lib/mfa";
import { goToPendingNext } from "@/lib/mcp-return";

export const Route = createFileRoute("/verifica-2fa")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Verifica in due passaggi — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Inserisci il codice temporaneo della tua app di autenticazione per completare l'accesso a MAILCRIPTY.",
      },
      { property: "og:title", content: "Verifica in due passaggi — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Secondo fattore di sicurezza per l'accesso alla casella cifrata MAILCRIPTY.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TwoFactorPage,
});

function TwoFactorPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data, error } = await supabase.auth.getUser();
      if (!active) return;
      if (error || !data.user) {
        navigate({ to: "/login", replace: true });
        return;
      }
      const pending = await mfaPending();
      if (active && !pending && !goToPendingNext()) navigate({ to: "/mailcripty", replace: true });
    })();
    return () => { active = false; };
  }, [navigate]);

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length < 6) return;
    setLoading(true);
    try {
      const { data, error: factorError } = await supabase.auth.mfa.listFactors();
      if (factorError) throw new Error("Impossibile verificare il secondo fattore. Riprova.");
      const factor = (data?.totp ?? []).find((f) => f.status === "verified");
      if (!factor) throw new Error("Nessun secondo fattore configurato");
      const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
      if (error) throw new Error("Codice non valido o scaduto");
      // Do not consume return URLs or fetch private data until the new token is accepted.
      if (await mfaPending()) throw new Error("Verifica non completata. Riprova.");
      await router.invalidate();
      await queryClient.invalidateQueries();
      if (goToPendingNext()) return;
      navigate({ to: "/mailcripty", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Verifica non riuscita");
      setCode("");
    } finally {
      setLoading(false);
    }
  };

  const cancel = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-start px-6 pt-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo size={48} withWordmark />
        </div>
        <h1 className="text-center text-lg font-semibold">Verifica in due passaggi</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Inserisci il codice a 6 cifre generato dalla tua app di autenticazione.
        </p>
        <form className="mt-6 space-y-4" onSubmit={verify}>
          <div className="space-y-2">
            <Label htmlFor="mfa-code">Codice</Label>
            <Input
              id="mfa-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="text-center font-mono text-lg tracking-[0.4em]"
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading || code.length < 6}>
            {loading ? "Verifica…" : "Conferma"}
          </Button>
        </form>
        <Button
          type="button"
          variant="link"
          disabled={loading}
          onClick={cancel}
          className="mt-6 w-full text-center text-sm text-muted-foreground underline underline-offset-4"
        >
          Annulla e torna all'accesso
        </Button>
      </div>
    </main>
  );
}
