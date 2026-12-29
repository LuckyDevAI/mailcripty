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
import { appleRevokeUrl } from "@/lib/oauth-account";

type Step = null | "disclaimer" | "confirm" | "master" | "final" | "deleted";

export function DeleteAccountButton({ className }: { className?: string }) {
  const [step, setStep] = useState<Step>(null);
  const [busy, setBusy] = useState(false);
  const [master, setMaster] = useState("");
  const [showMaster, setShowMaster] = useState(false);
  const [appleAccount, setAppleAccount] = useState(false);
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
      const { data } = await supabase.auth.getUser();
      const providers: unknown = data.user?.app_metadata?.providers;
      setAppleAccount(
        data.user?.app_metadata?.provider === "apple" ||
          (Array.isArray(providers) && providers.includes("apple")),
      );
      await run({ data: {} });
      await supabase.auth.signOut();
      toast.success("Account eliminato definitivamente.");
      setMaster("");
      setShowMaster(false);
      setStep("deleted");
    } catch (e) {
      toast.error("Eliminazione non riuscita", {
        description: e instanceof Error ? e.message : "Riprova più tardi.",
      });
    } finally {
      setBusy(false);
    }
  };

  const disconnectApple = () => {
    window.open(appleRevokeUrl(window.location.origin), "_blank", "noopener,noreferrer");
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
          <div className={`panel w-full p-6 ${step === "final" ? "max-w-3xl" : "max-w-lg"}`}>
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
                    • Le email interne che hai già inviato <strong>restano ai destinatari</strong>,
                    con i relativi allegati.
                  </li>
                  <li>
                    • <strong>Nessun rimborso</strong> sarà riconosciuto per il periodo di
                    abbonamento residuo.
                  </li>
                  <li>• L'operazione viene registrata nel log di sicurezza.</li>
                </ul>
                <div className="mt-6 flex flex-wrap justify-end gap-2">
                  <Button variant="secondary" size="sm" onClick={close}>
                    Annulla
                  </Button>
                  <Button variant="gold" size="sm" onClick={() => setStep("confirm")}>
                    Accetta
                  </Button>
                </div>
              </>
            ) : step === "confirm" ? (
              <>
                <h2 className="text-lg font-semibold">Sei sicuro?</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Conferma di voler procedere con la cancellazione del tuo account MAILCRIPTY.
                  Ti verrà chiesta la Master Password.
                </p>
                <div className="mt-6 flex flex-wrap justify-end gap-2">
                  <Button variant="secondary" size="sm" onClick={close}>
                    NO, non eliminare l'Account
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => setStep("master")}>
                    SÌ, prosegui
                  </Button>
                </div>
              </>
            ) : step === "master" ? (
              <>
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <KeyRound className="size-5 text-primary" /> Inserisci la Master Password
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Per motivi di sicurezza la Master Password è obbligatoria per eliminare
                  l'account.
                </p>
                <div className="mt-4 space-y-2">
                  <Label htmlFor="del-master">Master Password</Label>
                  <div className="flex gap-2">
                    <Input
                      id="del-master"
                      type={showMaster ? "text" : "password"}
                      autoComplete="current-password"
                      value={master}
                      onChange={(e) => setMaster(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && master && !busy) void verifyMaster();
                      }}
                      placeholder="••••••••"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setShowMaster((s) => !s)}
                    >
                      {showMaster ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </Button>
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap justify-end gap-2">
                  <Button variant="secondary" size="sm" disabled={busy} onClick={close}>
                    Annulla
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={busy || !master}
                    onClick={() => void verifyMaster()}
                  >
                    {busy && <Loader2 className="size-4 animate-spin" />} Verifica e prosegui
                  </Button>
                </div>
              </>
            ) : step === "deleted" ? (
              <>
                <h2 className="text-lg font-semibold">Account eliminato</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Il tuo account MailCripty è stato eliminato definitivamente.
                </p>
                {appleAccount && (
                  <div className="mt-5 rounded-md border border-border bg-surface p-4">
                    <p className="text-sm text-muted-foreground">
                      Per completare la disconnessione, revoca anche l’autorizzazione MailCripty dal tuo Apple ID.
                    </p>
                    <Button type="button" className="mt-4 w-full" onClick={disconnectApple}>
                      Disconnect Apple
                    </Button>
                  </div>
                )}
                <Button type="button" variant="secondary" className="mt-5 w-full" onClick={() => void navigate({ to: "/" })}>
                  Torna alla home
                </Button>
              </>
            ) : (
              <>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-destructive">
                  <AlertTriangle className="size-5" /> Ultima conferma
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Questa azione è definitiva e non potrà essere annullata.
                </p>
                <div className="mt-6 flex flex-nowrap items-center justify-end gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="whitespace-nowrap text-xs"
                    disabled={busy}
                    onClick={close}
                  >
                    NO, NON ELIMINARE L'ACCOUNT
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    className="whitespace-nowrap text-xs"
                    disabled={busy}
                    onClick={() => void handleDelete()}
                  >
                    {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}{" "}
                    SÌ, ELIMINA L'ACCOUNT DEFINITIVAMENTE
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
