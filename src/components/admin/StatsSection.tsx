import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { BarChart3, ChevronDown, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPlatformStats, type PlatformStats } from "@/lib/stats.functions";

const GB = 1024 ** 3;

function bytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < GB) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / GB).toFixed(2)} GB`;
}

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 border-b border-border/60 py-1.5 last:border-b-0">
      <p className="min-w-0 truncate font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </p>
      <p className="shrink-0 text-right text-sm font-semibold">
        {value}
        {hint && (
          <span className="ml-2 font-normal text-[11px] text-muted-foreground">{hint}</span>
        )}
      </p>
    </div>
  );
}

/** Statistiche complessive: volumi email, spazio occupato e proiezioni di crescita. */
export function StatsSection() {
  const load = useServerFn(getPlatformStats);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  const refresh = useCallback(async () => {
    setBusy(true);
    try {
      setStats(await load({}));
    } catch (e) {
      toast.error("Statistiche non disponibili", {
        description: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  }, [load]);

  useEffect(() => {
    if (open && !stats && !busy) void refresh();
  }, [open, stats, busy, refresh]);

  const totalBytes = stats ? stats.messages.bytes + stats.attachments.bytes : 0;
  const avgBytes =
    stats && stats.messages.total > 0 ? Math.round(totalBytes / stats.messages.total) : 0;
  const perDay30 = stats ? stats.messages.last30d / 30 : 0;
  const growthPerYear = avgBytes * perDay30 * 365;

  return (
    <div className="mt-8 panel p-5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="flex min-w-0 items-center gap-2">
          <BarChart3 className="size-4 shrink-0 text-primary" />
          <span className="truncate text-lg font-semibold">Statistiche</span>
          <ChevronDown
            className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
          />
        </span>
        {open && (
          <span
            className="shrink-0"
            onClick={(e) => {
              e.stopPropagation();
              void refresh();
            }}
          >
            <Button size="sm" variant="secondary" disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
              Aggiorna
            </Button>
          </span>
        )}
      </button>
      {open && (
        <>
          <p className="mt-1 text-sm text-muted-foreground">
            Volumi di posta e spazio occupato da tutti gli account. Solo dati aggregati: i
            contenuti restano cifrati.
          </p>

          {!stats ? (
            <p className="mt-6 text-sm text-muted-foreground">
              {busy ? "Calcolo in corso…" : "Nessun dato."}
            </p>
          ) : (
            <>
              <div className="mt-3.5 rounded-lg border border-border bg-surface-raised/30 px-3">
                <Tile
                  label="Email ricevute"
                  value={stats.messages.inbound.toLocaleString("it-IT")}
                  hint={`${stats.messages.unread.toLocaleString("it-IT")} non lette`}
                />
                <Tile
                  label="Email inviate"
                  value={stats.messages.outbound.toLocaleString("it-IT")}
                  hint={`${stats.messages.total.toLocaleString("it-IT")} in totale`}
                />
                <Tile label="Peso medio email" value={bytes(avgBytes)} hint="allegati inclusi" />
                <Tile
                  label="Spazio totale"
                  value={bytes(totalBytes)}
                  hint={`${bytes(stats.messages.bytes)} testi + ${bytes(stats.attachments.bytes)} allegati`}
                />
              </div>

          <div className="mt-2 rounded-lg border border-border bg-surface-raised/30 px-3">
            <Tile
              label="Allegati"
              value={stats.attachments.count.toLocaleString("it-IT")}
              hint={bytes(stats.attachments.bytes)}
            />
            <Tile
              label="Ultimi 30 giorni"
              value={stats.messages.last30d.toLocaleString("it-IT")}
              hint={`${stats.messages.last7d.toLocaleString("it-IT")} negli ultimi 7 giorni`}
            />
            <Tile
              label="Crescita stimata"
              value={`${bytes(growthPerYear)}/anno`}
              hint={`${perDay30.toFixed(1)} email al giorno`}
            />
            <Tile
              label="Spazio venduto"
              value={bytes(stats.quotaBytes)}
              hint={`usato il ${
                stats.quotaBytes > 0 ? ((totalBytes / stats.quotaBytes) * 100).toFixed(2) : "0"
              }%`}
            />
          </div>

          <div className="mt-2 rounded-lg border border-border bg-surface-raised/30 px-3">
            <Tile
              label="Cifrate E2EE"
              value={stats.messages.encrypted.toLocaleString("it-IT")}
              hint={`${stats.messages.plain.toLocaleString("it-IT")} non cifrate`}
            />
            <Tile
              label="Spam bloccato"
              value={stats.messages.spam.toLocaleString("it-IT")}
              hint={`${stats.messages.deleted.toLocaleString("it-IT")} nel cestino`}
            />
            <Tile
              label="Account"
              value={stats.users.total.toLocaleString("it-IT")}
              hint={`+${stats.users.new30d.toLocaleString("it-IT")} in 30 giorni`}
            />
            <Tile
              label="Piani attivi"
              value={Object.entries(stats.plans)
                .map(([k, v]) => `${k}: ${v}`)
                .join(" · ") || "—"}
            />
          </div>

          <div className="mt-5 rounded-lg border border-border bg-surface-raised/40 p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Serve uno storage esterno?
            </p>
            <p className="mt-2 text-sm">
              {totalBytes + growthPerYear > 100 * GB
                ? "Sì: entro dodici mesi si superano i 100 GB. Conviene spostare gli allegati su uno storage a oggetti (es. Wasabi)."
                : totalBytes + growthPerYear > 20 * GB
                  ? "Non ancora, ma tieni d'occhio la crescita: sopra i 100 GB uno storage a oggetti costa molto meno."
                  : "No: i volumi attuali rientrano ampiamente nello spazio incluso."}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Proiezione a 12 mesi: {bytes(totalBytes + growthPerYear)} complessivi.
            </p>
          </div>

          {stats.topSenders.length > 0 && (
            <div className="mt-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Mittenti più attivi
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                {stats.topSenders.map((s) => (
                  <li key={s.email} className="flex justify-between gap-4">
                    <span className="truncate font-mono text-xs">{s.email}</span>
                    <span className="text-muted-foreground">{s.n.toLocaleString("it-IT")}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="mt-4 text-xs text-muted-foreground">
            Aggiornato al {new Date(stats.generatedAt).toLocaleString("it-IT")}
          </p>
            </>
          )}
        </>
      )}
    </div>
  );
}
