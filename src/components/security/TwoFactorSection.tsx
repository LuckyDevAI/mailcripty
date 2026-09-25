import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ShieldCheck, Smartphone, Trash2 } from "lucide-react";

type Factor = { id: string; status: string; friendly_name?: string | null };
type Enrollment = { factorId: string; qr: string; secret: string };

export function TwoFactorSection({ bare }: { bare?: boolean }) {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [factor, setFactor] = useState<Factor | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [code, setCode] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (!error) {
      const totp = data?.totp ?? [];
      setFactor(totp.find((f) => f.status === "verified") ?? null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const startEnroll = async () => {
    setBusy(true);
    // Rimuove eventuali iscrizioni rimaste in sospeso da tentativi precedenti.
    const { data: existing } = await supabase.auth.mfa.listFactors();
    for (const f of existing?.totp ?? []) {
      if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: `MailCripty ${new Date().toISOString().slice(0, 10)}`,
    });
    setBusy(false);
    if (error || !data) {
      toast.error("Impossibile avviare la verifica in due passaggi", { description: error?.message });
      return;
    }
    setEnrollment({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    setCode("");
  };

  const confirmEnroll = async () => {
    if (!enrollment || code.trim().length < 6) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: enrollment.factorId,
      code: code.trim(),
    });
    setBusy(false);
    if (error) {
      toast.error("Codice non valido", { description: error.message });
      return;
    }
    toast.success("Verifica in due passaggi attivata");
    setEnrollment(null);
    setCode("");
    void load();
  };

  const disable = async () => {
    if (!factor) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.unenroll({ factorId: factor.id });
    setBusy(false);
    if (error) {
      toast.error("Impossibile disattivare", { description: error.message });
      return;
    }
    toast.success("Verifica in due passaggi disattivata");
    setFactor(null);
  };

  const body = (
    <>
      {!bare && (
        <>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <ShieldCheck className="size-4 text-primary" /> Verifica in due passaggi (2FA)
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Aggiunge un codice temporaneo all'accesso, generato da un'app come Google Authenticator,
            Aegis o 1Password. Protegge il conto anche se la password venisse rubata. Non sostituisce la
            Master Password, che resta l'unica chiave dei messaggi.
          </p>
        </>
      )}

      {loading ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Caricamento…
        </p>
      ) : factor ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="inline-flex items-center gap-2 text-sm font-medium text-primary">
            <Smartphone className="size-4" /> Attiva su questo account
          </p>
          <Button variant="destructive" onClick={disable} disabled={busy}>
            <Trash2 className="mr-2 size-4" /> Disattiva
          </Button>
        </div>
      ) : enrollment ? (
        <div className="mt-4 space-y-4">
          <p className="text-sm">
            Inquadra il codice con la tua app di autenticazione, poi inserisci il codice a 6 cifre.
          </p>
          <img
            src={enrollment.qr}
            alt="Codice QR per la verifica in due passaggi"
            className="size-44 rounded-lg border border-border bg-white p-2"
          />
          <p className="break-all font-mono text-xs text-muted-foreground">
            Chiave manuale: {enrollment.secret}
          </p>
          <div className="space-y-2">
            <Label htmlFor="totp-code">Codice a 6 cifre</Label>
            <Input
              id="totp-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="max-w-[10rem] font-mono tracking-[0.3em]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={confirmEnroll} disabled={busy || code.length < 6}>
              {busy ? <Loader2 className="mr-2 size-4 animate-spin" /> : null} Attiva
            </Button>
            <Button variant="secondary" onClick={() => setEnrollment(null)} disabled={busy}>
              Annulla
            </Button>
          </div>
        </div>
      ) : (
        <Button className="mt-4" onClick={startEnroll} disabled={busy}>
          {busy ? <Loader2 className="mr-2 size-4 animate-spin" /> : null} Attiva la verifica in due
          passaggi
        </Button>
      )}
    </>
  );
  if (bare) return <div>{body}</div>;
  return <section className="panel p-6">{body}</section>;
}
