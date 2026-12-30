import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, Loader2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getWarrantCanary, prepareCanaryRenewal, publishCanaryRenewal } from "@/lib/warrant-canary.functions";
import { italianDate, type CanaryDeclaration } from "@/lib/warrant-canary";

const KEY = ["warrant-canary"];
const NONE = [false, false, false, false];
const CODE = "overflow-x-auto rounded-md border border-border bg-surface p-3 font-mono text-xs text-foreground";

function downloadPayload(payload: string) {
  const url = URL.createObjectURL(new Blob([payload], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "canary.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Rinnovo manuale: quattro conferme, dichiarazione finale e firma creata fuori dall'app. */
export function WarrantCanarySection() {
  const queryClient = useQueryClient();
  const load = useServerFn(getWarrantCanary);
  const prepare = useServerFn(prepareCanaryRenewal);
  const publish = useServerFn(publishCanaryRenewal);
  const current = useQuery({ queryKey: KEY, queryFn: () => load() });

  const [draft, setDraft] = useState<CanaryDeclaration | null>(null);
  const [checks, setChecks] = useState(NONE);
  const [final, setFinal] = useState(false);
  const [signature, setSignature] = useState("");
  const reset = (next: CanaryDeclaration | null) => {
    setDraft(next);
    setChecks(NONE);
    setFinal(false);
    setSignature("");
  };

  const preparing = useMutation({
    mutationFn: () => prepare(),
    onSuccess: reset,
    onError: (e: Error) => toast.error("Rinnovo non preparato", { description: e.message }),
  });
  const publishing = useMutation({
    mutationFn: (d: CanaryDeclaration) =>
      publish({
        data: { version: d.version, issuedOn: d.issuedOn, confirmations: checks, finalConfirmation: final, signature },
      } as never),
    onSuccess: () => {
      reset(null);
      toast.success("Rinnovo pubblicato");
      void queryClient.invalidateQueries({ queryKey: KEY });
    },
    onError: (e: Error) => toast.error("Rinnovo non pubblicato", { description: e.message }),
  });

  const hasKey = !!current.data?.publicKey;
  const ready = hasKey && checks.every(Boolean) && final && signature.trim() !== "";

  return (
    <section className="mt-8 panel p-5" aria-labelledby="canary-admin">
      <h2 id="canary-admin" className="flex items-center gap-2 text-lg font-semibold">
        <ShieldAlert className="size-5 text-primary" /> Warrant Canary
      </h2>
      {current.isPending ? (
        <p className="mt-2 text-sm text-muted-foreground">Carico la dichiarazione…</p>
      ) : current.isError ? (
        <Button className="mt-3" size="sm" variant="outline" onClick={() => void current.refetch()}>
          Riprova a caricare la dichiarazione
        </Button>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">
          Dichiarazione del {italianDate(current.data.issuedOn)}, valida fino al {italianDate(current.data.expiresOn)}.{" "}
          {current.data.overdue && <strong className="text-destructive">Scaduta.</strong>} Il rinnovo non parte mai da
          solo.
        </p>
      )}

      {current.data && !hasKey && (
        <div className="mt-4 space-y-2 text-sm text-muted-foreground">
          <p>
            <strong className="text-foreground">Manca la chiave pubblica.</strong> Creala una sola volta sul tuo
            computer, poi invia in chat a Lovable soltanto il contenuto di <code>canary.pub</code>. Il file{" "}
            <code>canary-private.pem</code> resta a te e non va mai condiviso.
          </p>
          <pre className={CODE}>{`openssl genpkey -algorithm ed25519 -out canary-private.pem
openssl pkey -in canary-private.pem -pubout -out canary.pub`}</pre>
        </div>
      )}

      <Button className="mt-4" size="sm" disabled={preparing.isPending} onClick={() => preparing.mutate()}>
        {preparing.isPending && <Loader2 className="size-4 animate-spin" />} Prepara rinnovo
      </Button>

      {draft && (
        <div className="mt-5 space-y-5">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">1. Testo da firmare</h3>
            <pre className={`${CODE} whitespace-pre-wrap`} data-testid="canary-payload">{draft.payload}</pre>
            <Button size="sm" variant="outline" onClick={() => downloadPayload(draft.payload)}>
              <Download className="size-4" /> Scarica canary.txt
            </Button>
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold">2. Conferma ogni affermazione: MailCripty…</legend>
            {draft.statements.map((statement, i) => (
              <div key={statement} className="flex items-start gap-3">
                <Checkbox
                  id={`canary-check-${i}`}
                  checked={checks[i] ?? false}
                  onCheckedChange={(v) => setChecks((c) => c.map((old, j) => (j === i ? v === true : old)))}
                />
                <Label htmlFor={`canary-check-${i}`} className="leading-5">{statement}</Label>
              </div>
            ))}
            <div className="flex items-start gap-3 border-t border-border pt-3">
              <Checkbox id="canary-final" checked={final} onCheckedChange={(v) => setFinal(v === true)} />
              <Label htmlFor="canary-final" className="leading-5">
                Dichiaro che le affermazioni sono vere alla data odierna
              </Label>
            </div>
          </fieldset>

          <div className="space-y-2">
            <Label htmlFor="canary-signature" className="font-semibold">3. Firma creata sul tuo computer</Label>
            <pre className={CODE}>{`openssl pkeyutl -sign -inkey canary-private.pem -rawin -in canary.txt -out canary.sig
openssl base64 -A -in canary.sig`}</pre>
            <Textarea
              id="canary-signature"
              rows={3}
              spellCheck={false}
              className="font-mono text-xs"
              placeholder="Incolla qui la firma"
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
            />
          </div>

          <Button disabled={!ready || publishing.isPending} onClick={() => publishing.mutate(draft)}>
            {publishing.isPending && <Loader2 className="size-4 animate-spin" />} Pubblica rinnovo
          </Button>
        </div>
      )}
    </section>
  );
}
