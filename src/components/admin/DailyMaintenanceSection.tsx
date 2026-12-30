import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, RefreshCw, ShieldCheck, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getDailyMaintenanceStatus,
  runDailyMaintenanceNow,
  resumeSpamJob,
} from "@/lib/maintenance.functions";

type Status = Awaited<ReturnType<typeof getDailyMaintenanceStatus>>;

function fmt(iso: string | null) {
  return iso ? new Date(iso).toLocaleString("it-IT") : "mai";
}

/** Stato e comandi dell'aggiornamento giornaliero (filtro Spam + versione app). */
export function DailyMaintenanceSection() {
  const load = useServerFn(getDailyMaintenanceStatus);
  const runNow = useServerFn(runDailyMaintenanceNow);
  const resume = useServerFn(resumeSpamJob);

  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setStatus(await load({}));
    } catch (e) {
      toast.error("Stato non disponibile", {
        description: e instanceof Error ? e.message : undefined,
      });
    }
  }, [load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleRun = async () => {
    setBusy(true);
    try {
      const r = await runNow({});
      toast.success(
        r.skipped
          ? "Aggiornamento già in corso"
          : `Aggiornato: ${r.reputationUpdates} reputazioni, ${r.tokensLearned} parole, ${r.newSignatures} nuove impronte`,
      );
      await refresh();
    } catch (e) {
      toast.error("Aggiornamento non riuscito", {
        description: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleResume = async () => {
    setBusy(true);
    try {
      await resume({});
      toast.success("Filtro riattivato");
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-8 panel p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <ShieldCheck className="size-5 text-primary" /> Aggiornamento giornaliero
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Ogni notte alle 03:20 (UTC) il filtro Spam rilegge le segnalazioni approvate, ricalcola la
            reputazione dei mittenti, aggiunge le nuove impronte e ripulisce spam e impronte
            scadute. Le app desktop controllano gli aggiornamenti all'avvio e poi ogni 6 ore.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => void refresh()} disabled={busy}>
            <RefreshCw className="size-4" /> Aggiorna stato
          </Button>
          <Button size="sm" onClick={() => void handleRun()} disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <PlayCircle className="size-4" />}{" "}
            Esegui ora
          </Button>
        </div>
      </div>

      {!status ? (
        <p className="mt-4 inline-flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Carico lo stato…
        </p>
      ) : (
        <>
          <div className="mt-3 rounded-lg border border-border bg-surface px-3">
            {[
              { label: "Ultimo aggiornamento", value: fmt(status.spam.lastRunAt) },
              { label: "Segnalazioni da approvare", value: String(status.spam.pendingFeedback) },
              { label: "Impronte spam note", value: String(status.spam.signatures) },
              { label: "Parole imparate", value: String(status.spam.learnedWords) },
              { label: "Regole apprese da sole", value: String(status.spam.learnedRules) },
              {
                label: "Versione app pubblicata",
                value: status.app.version ?? "nessuna",
              },
            ].map((s) => (
              <div
                key={s.label}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 border-b border-border/60 py-1.5 last:border-b-0"
              >
                <p className="min-w-0 truncate font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  {s.label}
                </p>
                <p className="shrink-0 text-right text-sm font-medium">{s.value}</p>
              </div>
            ))}
          </div>


          {status.spam.running && (
            <p className="mt-3 text-xs text-muted-foreground">Aggiornamento in corso…</p>
          )}

          {status.spam.pausedReason && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3">
              <p className="text-sm text-destructive">
                Filtro in pausa: {status.spam.pausedReason}. Ogni notte viene tentata una singola
                prova per capire se il servizio AI è tornato disponibile.
              </p>
              <Button size="sm" variant="secondary" onClick={() => void handleResume()} disabled={busy}>
                Riattiva ora
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
