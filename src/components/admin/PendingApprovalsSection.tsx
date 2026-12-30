import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { listPendingApprovals, reviewOrgAddress, reviewSpamReport } from "@/lib/approvals.functions";

const KEY = ["admin", "pending-approvals"];

function Decision({ name, busy, onDecide }: { name: string; busy: boolean; onDecide: (approve: boolean) => void }) {
  return (
    <div className="flex shrink-0 gap-2">
      <Button size="sm" disabled={busy} aria-label={`Approva ${name}`} onClick={() => onDecide(true)}>
        Approva
      </Button>
      <Button size="sm" variant="outline" disabled={busy} aria-label={`Rifiuta ${name}`} onClick={() => onDecide(false)}>
        Rifiuta
      </Button>
    </div>
  );
}

/** Decisioni che toccano altri utenti: filtro antispam comune e indirizzi aziendali. */
export function PendingApprovalsSection() {
  const queryClient = useQueryClient();
  const load = useServerFn(listPendingApprovals);
  const reviewReport = useServerFn(reviewSpamReport);
  const reviewAddress = useServerFn(reviewOrgAddress);
  const pending = useQuery({ queryKey: KEY, queryFn: () => load() });
  const decide = useMutation({
    mutationFn: ({ kind, ...data }: { kind: "report" | "address"; id: string; approve: boolean }) =>
      kind === "report" ? reviewReport({ data }) : reviewAddress({ data }),
    onSuccess: (_, v) => toast.success(v.approve ? "Richiesta approvata" : "Richiesta rifiutata"),
    onError: (e: Error) => toast.error("Decisione non salvata", { description: e.message }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });

  return (
    <section className="mt-8 panel p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <ShieldCheck className="size-5 text-primary" /> Richieste da approvare
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Una segnalazione di spam cambia il filtro di tutti solo dopo la tua approvazione. Un indirizzo aziendale
        riceve posta solo dopo la tua conferma. Il testo delle email non viene mostrato.
      </p>

      {pending.isPending ? (
        <p className="mt-4 inline-flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Carico le richieste…
        </p>
      ) : pending.isError ? (
        <Button className="mt-4" size="sm" variant="outline" onClick={() => void pending.refetch()}>
          Riprova a caricare le richieste
        </Button>
      ) : (
        <>
          <h3 className="mt-4 text-sm font-semibold">Indirizzi aziendali ({pending.data.memberCount})</h3>
          {pending.data.members.length === 0 && (
            <p className="mt-1 text-sm text-muted-foreground">Nessun indirizzo in attesa.</p>
          )}
          <ul className="divide-y divide-border">
            {pending.data.members.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="break-all text-sm font-medium">{m.address}</p>
                  <p className="break-all text-xs text-muted-foreground">
                    {m.org} · assegnato a {m.email}
                  </p>
                </div>
                <Decision
                  name={m.address}
                  busy={decide.isPending}
                  onDecide={(approve) => decide.mutate({ kind: "address", id: m.id, approve })}
                />
              </li>
            ))}
          </ul>

          <h3 className="mt-4 text-sm font-semibold">Segnalazioni di spam ({pending.data.reportCount})</h3>
          {pending.data.reports.length === 0 && (
            <p className="mt-1 text-sm text-muted-foreground">Nessuna segnalazione in attesa.</p>
          )}
          <ul className="divide-y divide-border">
            {pending.data.reports.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="break-all text-sm font-medium">{r.sender_email}</p>
                  <p className="text-xs text-muted-foreground">
                    Segnalato il {new Date(r.created_at).toLocaleString("it-IT")}
                  </p>
                </div>
                <Decision
                  name={r.sender_email}
                  busy={decide.isPending}
                  onDecide={(approve) => decide.mutate({ kind: "report", id: r.id, approve })}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
