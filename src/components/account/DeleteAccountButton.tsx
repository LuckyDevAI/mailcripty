import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { AlertTriangle, Eye, EyeOff, KeyRound, Loader2, Trash2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { deleteMyAccount } from "@/lib/account.functions";
import { supabase } from "@/integrations/supabase/client";
import { decryptPrivateKey, type EncryptedBlob } from "@/lib/crypto";
import { useNavigate } from "@tanstack/react-router";

type Step = null | "disclaimer" | "confirm" | "master" | "final";

export function DeleteAccountButton({ className }: { className?: string }) {
  const [step, setStep] = useState<Step>(null);
  const [busy, setBusy] = useState(false);
  const [master, setMaster] = useState("");
  const [showMaster, setShowMaster] = useState(false);
  const navigate = useNavigate();
  const run = useServerFn(deleteMyAccount);

  const close = () => {
    setStep(null);
    setMaster("");
    setShowMaster(false);
  };

  const verifyMaster = async () => {
    if (!master) return;
    setBusy(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      if (!uid) throw new Error("Sessione scaduta");
      const { data } = await supabase
        .from("profiles")
        .select("encrypted_private_key")
        .eq("id", uid)
        .maybeSingle();
      const blob = ((data?.encrypted_private_key as unknown) as EncryptedBlob | null) ?? null;
      if (!blob) {
        // Nessuna chiave cifrata: non è possibile verificare, si prosegue.
        setStep("final");
        return;
      }
      await decryptPrivateKey(blob, master);
      setStep("final");
    } catch {
      toast.error("Master Password errata", {
        description: "Inserisci la Master Password corretta per continuare.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await run({ data: {} });
      await supabase.auth.signOut();
      toast.success("Account eliminato definitivamente.");
      close();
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
        <span className="pointer-events-none absolute left-0 top-full z-50 mt-2 whitespace-nowrap rounded-md border border-destructive/40 bg-popover px-3 py-1.5 text-left text-sm font-semibold tracking-tight text-destructive opacity-0 shadow-md transition-opacity group-hover:opacity-100">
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
