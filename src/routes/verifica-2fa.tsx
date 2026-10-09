import { createFileRoute, useNavigate } from "@tanstack/react-router";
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
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void (async () => {
      if (!(await mfaPending()) && !goToPendingNext()) navigate({ to: "/mailcripty", replace: true });
    })();
  }, [navigate]);

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length < 6) return;
    setLoading(true);
    const { data } = await supabase.auth.mfa.listFactors();
    const factor = (data?.totp ?? []).find((f) => f.status === "verified");
    if (!factor) {
      setLoading(false);
      toast.error("Nessun secondo fattore configurato");
      return;
    }
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: factor.id,
      code,
    });
    setLoading(false);
    if (error) {
      toast.error("Codice non valido", { description: error.message });
      setCode("");
      return;
    }
    if (goToPendingNext()) return;
    navigate({ to: "/mailcripty", replace: true });
  };

  const cancel = async () => {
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
        <button
          type="button"
          onClick={cancel}
          className="mt-6 w-full text-center text-sm text-muted-foreground underline underline-offset-4"
        >
          Annulla e torna all'accesso
        </button>
      </div>
    </main>
  );
}
