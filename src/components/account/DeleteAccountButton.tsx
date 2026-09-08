import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { deleteMyAccount } from "@/lib/account.functions";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "@tanstack/react-router";

type Step = null | "disclaimer" | "confirm";

export function DeleteAccountButton({ className }: { className?: string }) {
  const [step, setStep] = useState<Step>(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const run = useServerFn(deleteMyAccount);

  const handleDelete = async () => {
    setBusy(true);
    try {
      await run({ data: {} });
      await supabase.auth.signOut();
      toast.success("Account eliminato definitivamente.");
      setStep(null);
      void navigate({ to: "/" });
    } catch (e) {
      toast.error("Eliminazione non riuscita", {
        description: e instanceof Error ? e.message : "Riprova più tardi.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <span className="group relative inline-flex">
        <Button
          variant="danger"
          size="sm"
          className={className}
          onClick={() => setStep("disclaimer")}
        >
          <Trash2 className="size-4" /> Elimina account
        </Button>
        <span className="pointer-events-none absolute left-0 top-full z-50 mt-2 max-w-[min(20rem,calc(100vw-2rem))] rounded-md border border-destructive/40 bg-popover px-2 py-1 text-left text-xs font-semibold text-destructive opacity-0 shadow-md transition-opacity group-hover:opacity-100">
          ATTENZIONE: AZIONE IRREVERSIBILE !!!
        </span>
      </span>

      {step && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 p-4 backdrop-blur">
          <div className="panel w-full max-w-lg p-6">
            {step === "disclaimer" ? (
              <>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-destructive">
                  <AlertTriangle className="size-5" /> Attenzione: operazione irreversibile
                </h2>
                <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                  <li>
                    • L'eliminazione dell'account è <strong>definitiva e irreversibile</strong>.
                  </li>
                  <li>
                    • Perderai <strong>tutti i dati</strong>: messaggi cifrati, allegati, chiavi,
                    alias, rubrica, calendario e impostazioni.
                  </li>
                  <li>
                    • <strong>Nessun rimborso</strong> sarà riconosciuto per il periodo di
                    abbonamento residuo.
                  </li>
                  <li>• L'operazione viene registrata nel log di sicurezza.</li>
                </ul>
                <div className="mt-6 flex flex-wrap justify-end gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setStep(null)}>
                    Annulla
                  </Button>
                  <Button variant="gold" size="sm" onClick={() => setStep("confirm")}>
                    Accetta
                  </Button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold">Sei sicuro?</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Conferma la cancellazione definitiva del tuo account MAILCRIPTY.
                </p>
                <div className="mt-6 flex flex-wrap justify-end gap-2">
                  <Button variant="secondary" size="sm" disabled={busy} onClick={() => setStep(null)}>
                    NO, non eliminare l'Account
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={busy}
                    onClick={() => void handleDelete()}
                  >
                    {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}{" "}
                    SÌ, elimina definitivamente l'Account
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
