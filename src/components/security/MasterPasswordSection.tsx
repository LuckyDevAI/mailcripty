import { VaultLockSelector } from "./VaultLockSelector";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  decryptPrivateKey,
  encryptPrivateKey,
  generateRecoveryCode,
  normalizeRecoveryCode,
  type EncryptedBlob,
} from "@/lib/crypto";
import { generatePassword, passwordStrong } from "@/components/auth/PasswordField";
import { hasPasskey, removePasskey } from "@/lib/passkey";
import { RecoveryKitDialog } from "@/components/security/RecoveryKitDialog";
import { Copy, Eye, EyeOff, LifeBuoy, Loader2, ShieldAlert, Wand2 } from "lucide-react";

export function MasterPasswordSection({ userId, bare }: { userId: string | null; bare?: boolean }) {
  const [blob, setBlob] = useState<EncryptedBlob | null>(null);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [newRecoveryCode, setNewRecoveryCode] = useState<string | null>(null);
  const [email, setEmail] = useState("");

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
  }, []);

  /** Rigenera il Kit di ripristino: serve la Master Password attuale. */
  const regenerateKit = async () => {
    if (!userId || !blob) return;
    if (!current) {
      toast.error("Inserisci la Master Password attuale per rigenerare il kit");
      return;
    }
    setRegenerating(true);
    try {
      const privateKey = await decryptPrivateKey(blob, current);
      const code = generateRecoveryCode();
      const recoveryBlob = await encryptPrivateKey(privateKey, normalizeRecoveryCode(code));
      const { error } = await supabase
        .from("profiles")
        .update({ recovery_encrypted_private_key: recoveryBlob as unknown as never })
        .eq("id", userId);
      if (error) throw new Error(error.message);
      window.localStorage.setItem(`mc-recovery-pending-${userId}`, code);
      setNewRecoveryCode(code);
    } catch {
      toast.error("Rigenerazione non riuscita", {
        description: "Master Password errata o chiave non leggibile.",
      });
    } finally {
      setRegenerating(false);
    }
  };

  const load = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("profiles")
      .select("encrypted_private_key")
      .eq("id", userId)
      .maybeSingle();
    setBlob(((data?.encrypted_private_key as unknown) as EncryptedBlob | null) ?? null);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const change = async () => {
    if (!userId || !blob) return;
    if (!passwordStrong(next)) {
      toast.error("Nuova Master Password troppo debole", {
        description: "Almeno 20 caratteri, con numeri e simboli.",
      });
      return;
    }
    if (next !== confirm) {
      toast.error("Le due nuove password non coincidono");
      return;
    }
    setSaving(true);
    try {
      const privateKey = await decryptPrivateKey(blob, current);
      const reencrypted = await encryptPrivateKey(privateKey, next);
      const { error } = await supabase
        .from("profiles")
        .update({ encrypted_private_key: reencrypted as unknown as never })
        .eq("id", userId);
      if (error) throw new Error(error.message);
      setBlob(reencrypted);
      if (hasPasskey(userId)) removePasskey(userId);
      setCurrent("");
      setNext("");
      setConfirm("");
      toast.success("Master Password aggiornata", {
        description:
          "La chiave privata è stata ricifrata. Se usavi una passkey, riattivala con la nuova password.",
      });
    } catch (e) {
      toast.error("Cambio non riuscito", {
        description:
          e instanceof Error && e.message
            ? "Master Password attuale errata o chiave non leggibile."
            : "Riprova.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return bare ? (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Carico le impostazioni di sicurezza…
      </p>
    ) : (
      <section className="panel flex items-center gap-2 p-6 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Carico le impostazioni di sicurezza…
      </section>
    );
  }

  const body = (
    <>
      {!bare && (
        <>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <ShieldAlert className="size-4 text-primary" /> Cambia Master Password
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            La Master Password protegge la tua chiave privata: il cambio avviene solo nel browser, il
            server riceve unicamente il nuovo blob cifrato. Le email già ricevute restano leggibili.
          </p>
        </>
      )}

      {!blob ? (
        <p className="mt-4 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          Nessuna chiave privata cifrata su questo account: crea o carica prima le chiavi dalla
          pagina Firma digitale.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="mp-current">Master Password attuale</Label>
            <Input
              id="mp-current"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="mp-next">Nuova Master Password</Label>
            <Input
              id="mp-next"
              type={show ? "text" : "password"}
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              placeholder="almeno 20 caratteri"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="mp-confirm">Conferma nuova password</Label>
            <Input
              id="mp-confirm"
              type={show ? "text" : "password"}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="ripeti la nuova password"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 md:col-span-3">
            <Button type="button" variant="secondary" onClick={() => setShow((s) => !s)}>
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              {show ? "Nascondi" : "Mostra"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                const pw = generatePassword(24);
                setNext(pw);
                setConfirm(pw);
                setShow(true);
              }}
            >
              <Wand2 className="size-4" /> Genera password
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!next}
              onClick={async () => {
                await navigator.clipboard.writeText(next);
                toast.success("Password copiata");
              }}
            >
              <Copy className="size-4" /> Copia
            </Button>
            <Button
              className="ml-auto"
              disabled={saving || !current || !next || !confirm}
              onClick={() => void change()}
            >
              {saving && <Loader2 className="size-4 animate-spin" />} Aggiorna Master Password
            </Button>
          </div>

          <div className="md:col-span-3">
            <VaultLockSelector />
          </div>

          <p className="md:col-span-3 text-xs text-muted-foreground">
            Attenzione: se dimentichi la Master Password nessuno può recuperare le email cifrate.
            Dopo il cambio, la passkey su questo dispositivo viene rimossa e va riattivata.
          </p>

          <div className="md:col-span-3 rounded-lg border border-dashed border-border p-4">
            <p className="text-sm font-medium">Kit di ripristino</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Hai perso il codice del Kit di ripristino? Puoi generarne uno nuovo: il vecchio codice
              smetterà di funzionare. Serve la Master Password attuale (campo qui sopra).
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-3"
              disabled={regenerating || !current}
              onClick={() => void regenerateKit()}
            >
              {regenerating ? <Loader2 className="size-4 animate-spin" /> : <LifeBuoy className="size-4" />}
              Rigenera Kit di ripristino
            </Button>
          </div>
        </div>
      )}
      {newRecoveryCode && (
        <RecoveryKitDialog
          code={newRecoveryCode}
          email={email}
          onDone={() => {
            if (userId) window.localStorage.removeItem(`mc-recovery-pending-${userId}`);
            setNewRecoveryCode(null);
          }}
        />
      )}
    </>
  );
  if (bare) return <div>{body}</div>;
  return <section className="panel p-6">{body}</section>;
}
