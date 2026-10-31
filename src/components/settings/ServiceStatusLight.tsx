import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { RefreshCw, ChevronDown } from "lucide-react";

type Level = "ok" | "warn" | "down";
type Check = { name: string; level: Level; ms: number; note?: string | undefined; critical: boolean };

const SLOW_MS = 1500;

async function timed(
  name: string,
  critical: boolean,
  fn: () => Promise<string | void>,
): Promise<Check> {
  const t0 = performance.now();
  try {
    const note = await fn();
    const ms = Math.round(performance.now() - t0);
    return { name, critical, ms, level: ms > SLOW_MS ? "warn" : "ok", note: note || (ms > SLOW_MS ? "Risposta lenta" : undefined) };
  } catch (e) {
    const ms = Math.round(performance.now() - t0);
    const msg = e instanceof Error ? e.message : String(e);
    return { name, critical, ms, level: critical ? "down" : "warn", note: msg };
  }
}

async function reachable(path: string) {
  const r = await fetch(path, { method: "GET", cache: "no-store" });
  if (r.status >= 500) throw new Error(`Errore ${r.status}`);
}

export async function runServiceChecks(): Promise<Check[]> {
  return Promise.all([
    timed("Database e autenticazione", true, async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) throw new Error("Sessione non valida");
      const r = await supabase.from("profiles").select("id", { head: true, count: "exact" }).limit(1);
      if (r.error) throw new Error("Database non raggiungibile");
    }),
    timed("Posta in arrivo", true, () => reachable("/api/public/inbound-email")),
    timed("Invio posta", true, () => reachable("/api/public/send")),
    timed("Cifratura E2EE", true, async () => {
      if (!globalThis.crypto?.subtle) throw new Error("WebCrypto non disponibile");
      const k = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt"]);
      await crypto.subtle.encrypt({ name: "AES-GCM", iv: crypto.getRandomValues(new Uint8Array(12)) }, k, new Uint8Array(8));
    }),
    timed("Filtro antispam e regole", false, async () => {
      if (typeof indexedDB === "undefined") throw new Error("Archivio locale non disponibile");
    }),
    timed("Spazio cifrato", false, async () => {
      const { error } = await supabase.rpc("mailbox_storage_bytes" as never);
      if (error) throw new Error("Quota non verificabile");
    }),
  ]);
}

export function overall(checks: Check[]): Level {
  if (checks.some((c) => c.level === "down")) return "down";
  if (checks.some((c) => c.level === "warn")) return "warn";
  return "ok";
}

const LABEL: Record<Level, string> = {
  ok: "Servizi tutti attivi",
  warn: "Servizi sotto controllo",
  down: "Servizi non attivi",
};
const DOT: Record<Level, string> = {
  ok: "bg-[hsl(142_70%_45%)]",
  warn: "bg-[hsl(32_95%_52%)]",
  down: "bg-destructive",
};

export function ServiceStatusLight() {
  const [checks, setChecks] = useState<Check[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [at, setAt] = useState<Date | null>(null);
  const [open, setOpen] = useState(false);

  const run = useCallback(async () => {
    setBusy(true);
    try {
      setChecks(await runServiceChecks());
      setAt(new Date());
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void run();
    const id = window.setInterval(() => void run(), 5 * 60 * 1000);
    return () => window.clearInterval(id);
  }, [run]);

  const level = checks ? overall(checks) : null;

  return (
    <div className="rounded-md border border-border bg-card p-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-col gap-1 rounded-md bg-muted p-1.5" aria-hidden>
          {(["down", "warn", "ok"] as Level[]).map((l) => (
            <span key={l} className={`size-3 rounded-full ${level === l ? DOT[l] : "bg-muted-foreground/20"}`} />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{level ? LABEL[level] : "Verifica in corso…"}</p>
          <p className="text-xs text-muted-foreground">
            {at ? `Ultima verifica: ${at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "—"}
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => void run()} disabled={busy}>
          <RefreshCw className={`size-4 ${busy ? "animate-spin" : ""}`} /> Verifica ora
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          Dettagli <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </Button>
      </div>
      {open && checks && (
        <ul className="mt-3 space-y-1 border-t border-border pt-2">
          {checks.map((c) => (
            <li key={c.name} className="flex items-center gap-2 text-xs">
              <span className={`size-2.5 shrink-0 rounded-full ${DOT[c.level]}`} />
              <span className="flex-1">{c.name}{c.note ? ` — ${c.note}` : ""}</span>
              <span className="font-mono text-muted-foreground">{c.ms} ms</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
