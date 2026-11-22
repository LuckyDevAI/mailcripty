import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, MoreHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  adminDeleteUser,
  adminSendPasswordReset,
  adminSetPlan,
  adminSetSuspended,
  adminUserDetails,
  type AdminUserDetails,
} from "@/lib/admin-users.functions";
import type { PlanTier } from "@/lib/plans";

export type AdminRowLite = { id: string; email: string; tier: PlanTier; suspended: boolean; isSelf: boolean };

function fmtBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

export function UserAdminActions({ row, onChanged }: { row: AdminRowLite; onChanged: () => void }) {
  const reset = useServerFn(adminSendPasswordReset);
  const suspend = useServerFn(adminSetSuspended);
  const del = useServerFn(adminDeleteUser);
  const details = useServerFn(adminUserDetails);
  const setPlan = useServerFn(adminSetPlan);
  const [open, setOpen] = useState<null | "details" | "delete" | "expiry">(null);
  const [info, setInfo] = useState<AdminUserDetails | null>(null);
  const [confirm, setConfirm] = useState("");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      onChanged();
      return true;
    } catch (e) {
      toast.error("Operazione non riuscita", { description: (e as Error).message });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const extend = (days: number) =>
    run(
      () =>
        setPlan({
          data: {
            userId: row.id,
            tier: row.tier === "free" ? "pro" : row.tier,
            expiresAt: new Date(Date.now() + days * 86400000).toISOString(),
          },
        }),
      "Scadenza aggiornata",
    );

  return (
    <>
      {!row.isSelf && (
        <Button
          type="button"
          variant="destructive"
          size="sm"
          className="mr-1 h-8 gap-1 px-2 text-xs whitespace-nowrap"
          aria-label={`Elimina account di ${row.email}`}
          disabled={busy}
          onClick={() => {
            setConfirm("");
            setOpen("delete");
          }}
        >
          <Trash2 className="size-3.5" /> Elimina account
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon" variant="ghost" aria-label={`Azioni per ${row.email}`} disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <MoreHorizontal className="size-4" />}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onSelect={async () => {
              setInfo(null);
              setOpen("details");
              try {
                setInfo(await details({ data: { userId: row.id } }));
              } catch (e) {
                toast.error("Dettagli non disponibili", { description: (e as Error).message });
              }
            }}
          >
            Scheda dettagli
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => run(() => reset({ data: { userId: row.id } }), "Link per la password inviato")}>
            Invia link reset password
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => extend(30)}>Scadenza +30 giorni</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => extend(365)}>Scadenza +1 anno</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setOpen("expiry")}>Scadenza personalizzata…</DropdownMenuItem>
          {!row.isSelf && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() =>
                  run(
                    () => suspend({ data: { userId: row.id, suspended: !row.suspended } }),
                    row.suspended ? "Account riattivato" : "Account sospeso",
                  )
                }
              >
                {row.suspended ? "Riattiva account" : "Sospendi account"}
              </DropdownMenuItem>
              <DropdownMenuItem className="text-destructive" onSelect={() => { setConfirm(""); setOpen("delete"); }}>
                Elimina account…
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={open === "details"} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="break-all">{row.email}</DialogTitle>
            <DialogDescription>Solo dati di servizio: i contenuti delle email restano cifrati.</DialogDescription>
          </DialogHeader>
          {!info ? (
            <Loader2 className="mx-auto size-5 animate-spin" />
          ) : (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Ultimo accesso</dt>
              <dd>{info.lastSignIn ? new Date(info.lastSignIn).toLocaleString("it-IT") : "—"}</dd>
              <dt className="text-muted-foreground">Email confermata</dt>
              <dd>{info.emailConfirmed ? "Sì" : "No"}</dd>
              <dt className="text-muted-foreground">Verifica a due fattori</dt>
              <dd>{info.mfaFactors > 0 ? `Attiva (${info.mfaFactors})` : "Non attiva"}</dd>
              <dt className="text-muted-foreground">Messaggi</dt>
              <dd>{info.messages}</dd>
              <dt className="text-muted-foreground">Allegati</dt>
              <dd>{info.attachments} · {fmtBytes(info.attachmentBytes)}</dd>
              <dt className="text-muted-foreground">Alias attivi</dt>
              <dd className="max-h-32 overflow-auto break-all font-mono text-xs">{info.aliases.join(", ") || "—"}</dd>
              <dt className="text-muted-foreground">Aziende</dt>
              <dd className="break-all text-xs">{info.orgs.join(", ") || "—"}</dd>
            </dl>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={open === "expiry"} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Scadenza personalizzata</DialogTitle>
            <DialogDescription>{row.email}</DialogDescription>
          </DialogHeader>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <Button
            disabled={!date || busy}
            onClick={async () => {
              const ok = await run(
                () =>
                  setPlan({
                    data: {
                      userId: row.id,
                      tier: row.tier === "free" ? "pro" : row.tier,
                      expiresAt: new Date(`${date}T23:59:59`).toISOString(),
                    },
                  }),
                "Scadenza aggiornata",
              );
              if (ok) setOpen(null);
            }}
          >
            Salva
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={open === "delete"} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Elimina account definitivamente</DialogTitle>
            <DialogDescription>
              Operazione irreversibile: account, chiavi e messaggi vengono cancellati. Scrivi l'email per confermare.
            </DialogDescription>
          </DialogHeader>
          <p className="break-all font-mono text-xs">{row.email}</p>
          <Input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Email dell'utente" />
          <Button
            variant="destructive"
            disabled={busy || confirm.trim().toLowerCase() !== row.email.toLowerCase()}
            onClick={async () => {
              const ok = await run(() => del({ data: { userId: row.id, confirmEmail: confirm } }), "Account eliminato");
              if (ok) setOpen(null);
            }}
          >
            Elimina
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
