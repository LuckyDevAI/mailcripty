import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/brand/Logo";
import { HandleField, type HandleStatus } from "@/components/auth/HandleField";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { claimOAuthMailAddress } from "@/lib/oauth-account.functions";
import { COMPLETE_ACCOUNT_PATH } from "@/lib/oauth-account";
import { mfaPending } from "@/lib/mfa";
import { rememberNext } from "@/lib/mcp-return";

export const Route = createFileRoute("/completa-account")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Completa il tuo account — MAILCRIPTY" },
      {
        name: "description",
        content: "Scegli il tuo indirizzo @mailcripty.com dopo l’accesso con Apple o Google.",
      },
      { property: "og:title", content: "Completa il tuo account — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Assegna la tua casella MailCripty e prepara la cifratura end-to-end.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CompleteAccountPage,
});

function CompleteAccountPage() {
  const navigate = useNavigate();
  const claimAddress = useServerFn(claimOAuthMailAddress);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [handle, setHandle] = useState("");
  const [handleStatus, setHandleStatus] = useState<HandleStatus>("idle");

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data, error } = await supabase.auth.getUser();
      if (!active) return;
      if (error || !data.user) {
        navigate({ to: "/login", replace: true });
        return;
      }
      if (await mfaPending()) {
        rememberNext(COMPLETE_ACCOUNT_PATH);
        navigate({ to: "/verifica-2fa", replace: true });
        return;
      }
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("mailcripty_address")
        .eq("id", data.user.id)
        .maybeSingle();
      if (!active) return;
      if (profileError) {
        toast.error("Impossibile leggere il profilo. Riprova.");
        setChecking(false);
        return;
      }
      if (profile?.mailcripty_address) {
        navigate({ to: "/mailcripty", replace: true });
        return;
      }
      setChecking(false);
    })();
    return () => {
      active = false;
    };
  }, [navigate]);

  const claim = async () => {
    if (handleStatus !== "free") return;
    setBusy(true);
    try {
      const result = await claimAddress({ data: { handle } });
      if (!result.ok) {
        toast.error(result.error);
        setHandleStatus("taken");
        return;
      }
      toast.success("Casella MailCripty attivata", { description: result.address });
      navigate({ to: "/mailcripty", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Attivazione non riuscita");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  };

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <Logo size={56} withWordmark />
        <span className="sr-only">Aggiornamento sessione…</span>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-start justify-center px-6 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo size={48} withWordmark />
        </div>
        <h1 className="text-center text-2xl font-semibold">Scegli la tua casella MailCripty</h1>
        <p className="mt-3 text-center text-sm text-muted-foreground">
          L’accesso è completato. Scegli ora l’indirizzo @mailcripty.com per la tua posta cifrata.
          L’email usata dal provider resta privata.
        </p>
        <div className="mt-6">
          <HandleField
            value={handle}
            onChange={setHandle}
            status={handleStatus}
            onStatusChange={setHandleStatus}
          />
        </div>
        <Button
          type="button"
          className="mt-5 min-h-11 w-full"
          disabled={busy || handleStatus !== "free"}
          onClick={() => void claim()}
        >
          {busy ? "Attivazione…" : "Attiva la casella e continua"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="mt-3 min-h-11 w-full"
          disabled={busy}
          onClick={() => void navigate({ to: "/mailcripty", replace: true })}
        >
          Continua con il mio indirizzo attuale
        </Button>
        <Button type="button" variant="link" className="mt-4 w-full" disabled={busy} onClick={() => void cancel()}>
          Esci e torna all’accesso
        </Button>
      </div>
    </main>
  );
}
