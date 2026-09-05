import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Plus, RefreshCw, ShieldBan, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  listSpamRules,
  createSpamRule,
  updateSpamRule,
  type AdminSpamRule,
} from "@/lib/spam-guard.functions";

/** Gestione delle parole/pattern bloccati dal filtro antispam (livello aggiornabile). */
export function SpamRulesSection() {
  const load = useServerFn(listSpamRules);
  const create = useServerFn(createSpamRule);
  const update = useServerFn(updateSpamRule);

  const [rules, setRules] = useState<AdminSpamRule[]>([]);
  const [pattern, setPattern] = useState("");
  const [weight, setWeight] = useState("30");
  const [isRegex, setIsRegex] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const r = await load({});
      setRules(r.rules);
    } catch (e) {
      toast.error("Regole non disponibili", {
        description: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleAdd = async () => {
    if (!pattern.trim()) return;
    setBusy(true);
    try {
      await create({
        data: { pattern, weight: Number(weight) || 30, isRegex },
      });
      setPattern("");
      toast.success("Regola aggiunta");
      await refresh();
    } catch (e) {
      toast.error("Regola non aggiunta", {
        description: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleUpdate = async (id: string, patch: { enabled?: boolean; remove?: boolean }) => {
    setBusy(true);
    try {
      await update({ data: { id, ...patch } });
      await refresh();
    } catch (e) {
      toast.error("Modifica non riuscita", {
        description: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldBan className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Regole antispam</h2>
        </div>
        <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={busy || loading}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Aggiorna
        </Button>
      </div>

      <p className="mb-4 text-sm text-muted-foreground">
        Le parole e i pattern aggiunti qui vengono applicati sia in scrittura (prima dell&apos;invio)
        sia sul server, dove resta il controllo definitivo.
      </p>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Input
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          placeholder="parola o pattern da bloccare"
          className="max-w-xs"
        />
        <Input
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
          type="number"
          min={1}
          max={100}
          className="w-24"
          aria-label="Peso"
        />
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" checked={isRegex} onChange={(e) => setIsRegex(e.target.checked)} />
          regex
        </label>
        <Button onClick={() => void handleAdd()} disabled={busy || !pattern.trim()}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
          Aggiungi
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Caricamento…
        </div>
      ) : rules.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nessuna regola registrata.</p>
      ) : (
        <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
          {rules.map((r) => (
            <li
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <span className="font-mono break-all">{r.pattern}</span>
                <span className="ml-2 text-xs text-muted-foreground">
                  peso {r.weight} · {r.origin}
                  {r.is_regex ? " · regex" : ""} · {r.hits} match
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleUpdate(r.id, { enabled: !r.enabled })}
                >
                  {r.enabled ? "Disattiva" : "Attiva"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleUpdate(r.id, { remove: true })}
                  aria-label="Elimina regola"
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
