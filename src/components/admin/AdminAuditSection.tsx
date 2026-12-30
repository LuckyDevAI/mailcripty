import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type Entry = { id: string; actor_email: string | null; target_email: string | null; action: string; details: unknown; created_at: string };

const LABELS: Record<string, string> = {
  plan: "Piano modificato",
  role: "Ruolo modificato",
  suspend: "Account sospeso",
  unsuspend: "Account riattivato",
  password_reset: "Reset password inviato",
  invite: "Utente invitato",
  canary_renew: "Warrant Canary rinnovato",
  delete: "Account eliminato",
  external_send_pause: "Invio esterno sospeso",
  external_send_resume: "Invio esterno riattivato",
};

export function AdminAuditSection({ refreshKey }: { refreshKey: number }) {
  const [rows, setRows] = useState<Entry[]>([]);
  useEffect(() => {
    void supabase
      .from("admin_audit_log")
      .select("id, actor_email, target_email, action, details, created_at")
      .order("created_at", { ascending: false })
      .limit(100)
      .then(({ data }) => setRows((data ?? []) as Entry[]));
  }, [refreshKey]);

  return (
    <div className="mt-8 panel p-5">
      <h2 className="text-lg font-semibold">Registro azioni admin</h2>
      <p className="mt-1 text-sm text-muted-foreground">Ultime 100 modifiche fatte dagli amministratori.</p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-border text-left font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              <th className="py-2 pr-4">Data</th>
              <th className="py-2 pr-4">Admin</th>
              <th className="py-2 pr-4">Azione</th>
              <th className="py-2">Utente</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const d = (r.details ?? {}) as Record<string, unknown>;
              const extra = d["tier"] ? ` → ${String(d["tier"]).toUpperCase()}` : d["role"] ? ` → ${String(d["role"])}` : "";
              return (
                <tr key={r.id} className="border-b border-border/60">
                  <td className="py-2 pr-4 text-muted-foreground">{new Date(r.created_at).toLocaleString("it-IT")}</td>
                  <td className="py-2 pr-4 font-mono text-xs">{r.actor_email ?? "—"}</td>
                  <td className="py-2 pr-4">{(LABELS[r.action] ?? r.action) + extra}</td>
                  <td className="py-2 font-mono text-xs break-all">{r.target_email ?? "—"}</td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr><td colSpan={4} className="py-6 text-center text-muted-foreground">Nessuna azione registrata.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
