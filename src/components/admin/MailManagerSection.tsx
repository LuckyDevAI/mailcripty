import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Download, Gavel, ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  listAccountModeration,
  listAccountAliases,
  listOrgMemberships,
  setAccountModeration,
  exportAccountMetadata,
  type ModerationState,
  type DeliveryReportCount,
  type OrgMembership,
} from "@/lib/mailmanager.functions";

type Account = { id: string; email: string };

type Field = "suspended" | "mail_frozen" | "metadata_delivery" | "external_send_paused";

export function MailManagerSection({ accounts }: { accounts: Account[] }) {
  const load = useServerFn(listAccountModeration);
  const save = useServerFn(setAccountModeration);
  const exportMeta = useServerFn(exportAccountMetadata);
  const loadAliases = useServerFn(listAccountAliases);
  const loadOrgs = useServerFn(listOrgMemberships);

  const [states, setStates] = useState<Record<string, ModerationState>>({});
  const [reports, setReports] = useState<Record<string, DeliveryReportCount>>({});
  const [aliases, setAliases] = useState<Record<string, string[]>>({});
  const [orgs, setOrgs] = useState<Record<string, OrgMembership[]>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [res, aliasRes, orgRes] = await Promise.all([load({}), loadAliases({}), loadOrgs({})]);
      const map: Record<string, ModerationState> = {};
      for (const s of res.states) map[s.user_id] = s;
      setStates(map);
      setReports(Object.fromEntries(res.reports.map((r) => [r.user_id, r])));
      const aliasMap: Record<string, string[]> = {};
      for (const a of aliasRes.aliases) {
        (aliasMap[a.user_id] ??= []).push(a.address);
      }
      setAliases(aliasMap);
      const orgMap: Record<string, OrgMembership[]> = {};
      for (const m of orgRes.memberships) {
        (orgMap[m.user_id] ??= []).push(m);
      }
      setOrgs(orgMap);
    } catch (e) {
      toast.error("Impossibile leggere gli stati", {
        description: e instanceof Error ? e.message : undefined,
      });
    }
      setLoading(false);
  }, [load, loadAliases, loadOrgs]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? accounts.filter(
          (a) =>
            a.email.toLowerCase().includes(q) ||
            (aliases[a.id] ?? []).some((x) => x.toLowerCase().includes(q)) ||
            (orgs[a.id] ?? []).some((m) => m.address.toLowerCase().includes(q)),
        )
      : accounts;
    return list.slice(0, 100);
  }, [accounts, aliases, orgs, query]);

  const toggle = async (userId: string, field: Field, value: boolean) => {
    setBusy(userId + field);
    try {
      const res = await save({ data: { userId, field, value } });
      setStates((prev) => ({ ...prev, [userId]: res.state }));
      toast.success("Impostazione aggiornata");
    } catch (e) {
      toast.error("Modifica non riuscita", {
        description: e instanceof Error ? e.message : undefined,
      });
    }
    setBusy(null);
  };

  const download = async (userId: string) => {
    setBusy(userId + "export");
    try {
      const res = await exportMeta({ data: { userId } });
      const header = "id,direzione,mittente,destinatario,data,cifrata,allegati,stato";
      const csv = [
        header,
        ...res.records.map((r) =>
          [
            r.id,
            r.direction,
            r.sender_email,
            r.recipient_email,
            r.created_at,
            r.is_encrypted ? "si" : "no",
            r.has_attachments ? "si" : "no",
            r.status,
          ]
            .map((v) => {
              // Neutralizza formule nei fogli di calcolo (=, +, -, @, tab, CR).
              const cell = String(v ?? "");
              const safe = /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell;
              return `"${safe.replace(/"/g, '""')}"`;
            })
            .join(","),
        ),
      ].join("\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `metadati-${res.email.replace(/[^a-z0-9._-]/gi, "_")}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`${res.records.length} righe di metadati esportate`);
    } catch (e) {
      toast.error("Esportazione non riuscita", {
        description: e instanceof Error ? e.message : undefined,
      });
    }
    setBusy(null);
  };

  return (
    <section className="mt-8 panel p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="inline-flex items-center gap-2 text-lg font-semibold">
            <Gavel className="size-4 text-primary" /> MailManager
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Sospensione account, congelamento della posta, consegna dei metadati e sospensione del solo
            invio verso l’esterno (automatica dopo 3 reclami spam in 30 giorni, riattivabile qui). Il
            contenuto dei messaggi resta cifrato end-to-end e non è accessibile.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>
          {loading ? <Loader2 className="size-4 animate-spin" /> : "Aggiorna"}
        </Button>
      </div>

      <Input
        placeholder="Cerca per email…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="mt-4 max-w-sm"
      />

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[920px] text-sm">
          <thead>
            <tr className="border-b border-border text-left font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              <th className="py-2 pr-4">Account</th>
              <th className="py-2 pr-4">Sospensione</th>
              <th className="py-2 pr-4">Congelamento email</th>
              <th className="py-2 pr-4">Consegna metadati</th>
              <th className="py-2 pr-4">Invio esterno sospeso</th>
              <th className="py-2">Metadati</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((a) => {
              const s = states[a.id];
              const rows: { field: Field; checked: boolean }[] = [
                { field: "suspended", checked: Boolean(s?.suspended) },
                { field: "mail_frozen", checked: Boolean(s?.mail_frozen) },
                { field: "metadata_delivery", checked: Boolean(s?.metadata_delivery) },
                { field: "external_send_paused", checked: Boolean(s?.external_send_paused) },
              ];
              return (
                <tr key={a.id} className="border-b border-border/60">
                  <td className="py-2.5 pr-4 font-mono text-xs align-top">
                    <div>{a.email}</div>
                    {((aliases[a.id] ?? []).length > 0 || (orgs[a.id] ?? []).length > 0) && (
                      <Collapsible className="mt-1">
                        <CollapsibleTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-auto gap-1 px-1 py-1 text-xs"
                            aria-label={`Alias e indirizzi aziendali di ${a.email}`}
                          >
                            Alias e indirizzi ({(aliases[a.id] ?? []).length + (orgs[a.id] ?? []).length})
                            <ChevronDown className="size-3.5" />
                          </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <ul className="mt-1 max-h-48 space-y-0.5 overflow-y-auto">
                            {(aliases[a.id] ?? []).map((alias) => (
                              <li key={alias} className="break-all text-gold text-[11px]">
                                ↳ {alias}
                              </li>
                            ))}
                            {(orgs[a.id] ?? []).map((m) => (
                              <li key={m.address} className="break-all text-[11px] text-primary">
                                ⬢ {m.address} · {m.org_name}
                                {m.status !== "active" ? ` (${m.status})` : ""}
                              </li>
                            ))}
                          </ul>
                        </CollapsibleContent>
                      </Collapsible>
                    )}
                  </td>
                  {rows.map((r) => (
                    <td key={r.field} className="py-2.5 pr-4">
                      <label className="inline-flex items-center gap-2">
                        <Checkbox
                          checked={r.checked}
                          disabled={busy === a.id + r.field}
                          onCheckedChange={(v) => void toggle(a.id, r.field, v === true)}
                        />
                        <span className="text-xs text-muted-foreground">
                          {r.checked ? "attiva" : "disattiva"}
                        </span>
                      </label>
                      {r.field === "external_send_paused" && reports[a.id] && (
                        <p className="mt-1 text-[11px] text-destructive">
                          {reports[a.id]?.complaints ?? 0} reclami spam · {reports[a.id]?.bounces ?? 0} indirizzi inesistenti (30 gg)
                        </p>
                      )}
                    </td>
                  ))}
                  <td className="py-2.5">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!s?.metadata_delivery || busy === a.id + "export"}
                      onClick={() => void download(a.id)}
                    >
                      {busy === a.id + "export" ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Download className="size-3.5" />
                      )}
                      CSV
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
