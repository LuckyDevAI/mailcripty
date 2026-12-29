import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Link2, Loader2, UserCheck, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  adminSetAliasShare,
  adminSetManager,
  adminSharedAliasOverview,
  type ManagerCandidate,
  type SharedAliasRow,
} from "@/lib/shared-aliases.functions";
import { ensureSharedAliasKeys } from "@/lib/shared-alias-keys";

/** Approvazione dei Manager e assegnazione degli alias condivisi (solo admin). */
export function SharedAliasesSection() {
  const load = useServerFn(adminSharedAliasOverview);
  const setManager = useServerFn(adminSetManager);
  const setShare = useServerFn(adminSetAliasShare);
  const [users, setUsers] = useState<ManagerCandidate[]>([]);
  const [aliases, setAliases] = useState<SharedAliasRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [userQuery, setUserQuery] = useState("");
  const [aliasQuery, setAliasQuery] = useState("");

  const refresh = useCallback(async () => {
    try {
      const res = await load();
      setUsers(res.users);
      setAliases(res.aliases);
    } catch (e) {
      toast.error("Alias condivisi non caricati", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setLoading(false);
    }
  }, [load]);

  useEffect(() => { void refresh(); }, [refresh]);

  const managers = useMemo(() => users.filter((u) => u.isManager), [users]);
  const [linkQuery, setLinkQuery] = useState<Record<string, string>>({});
  const userQ = userQuery.trim().toLowerCase();
  const foundUsers = useMemo(
    () => (userQ.length >= 2 ? users.filter((u) => !u.isManager && u.email.toLowerCase().includes(userQ)).slice(0, 20) : []),
    [users, userQ],
  );
  const shownAliases = useMemo(
    () => aliases.filter((a) => a.address.includes(aliasQuery.trim().toLowerCase())),
    [aliases, aliasQuery],
  );

  const toggleManager = async (u: ManagerCandidate) => {
    setBusy(u.id);
    try {
      await setManager({ data: { userId: u.id, manager: !u.isManager } });
      if (u.isManager) await ensureSharedAliasKeys();
      toast.success(u.isManager ? `${u.email} non è più Manager` : `${u.email} è ora Manager`);
      await refresh();
    } catch (e) {
      toast.error("Operazione non riuscita", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setBusy(null);
    }
  };

  const toggleShare = async (a: SharedAliasRow, managerId: string, shared: boolean) => {
    setBusy(`${a.aliasId}:${managerId}`);
    try {
      await setShare({ data: { aliasId: a.aliasId, managerId, shared } });
      await ensureSharedAliasKeys();
      await refresh();
    } catch (e) {
      toast.error("Condivisione non aggiornata", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="panel space-y-5 p-4">
      <div>
        <p className="flex items-center gap-2 font-mono text-sm uppercase tracking-[0.16em] text-muted-foreground">
          <Users className="size-4" /> Manager e alias condivisi
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Approva i Manager (fino a 100 alias ciascuno) e scegli quali dei tuoi alias condividere. Chi
          condivide un alias riceve ogni email nella propria posta, cifrata con la propria chiave, e
          vede anche le risposte inviate dagli altri.
        </p>
      </div>

      {loading ? (
        <Loader2 className="size-5 animate-spin text-primary" />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="min-w-0 space-y-2">
            <p className="text-sm font-semibold">Manager approvati ({managers.length})</p>
            <Input placeholder="Cerca email da approvare (almeno 2 lettere)" value={userQuery} onChange={(e) => setUserQuery(e.target.value)} />
            {userQ.length >= 2 && (
              <ul className="max-h-60 space-y-1 overflow-y-auto">
                {foundUsers.length === 0 && <li className="text-xs text-muted-foreground">Nessun account trovato.</li>}
                {foundUsers.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm">
                    <span className="min-w-0 truncate">{u.email}</span>
                    <Button size="sm" disabled={busy === u.id} onClick={() => void toggleManager(u)}>
                      <UserCheck className="size-4" /> Approva
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <ul className="max-h-80 space-y-1 overflow-y-auto">
              {managers.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm">
                  <span className="min-w-0 truncate">{u.email}</span>
                  <Button size="sm" variant="outline" disabled={busy === u.id} onClick={() => void toggleManager(u)}>Revoca</Button>
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0 space-y-2">
            <p className="text-sm font-semibold">I tuoi alias ({aliases.length})</p>
            <Input placeholder="Cerca alias (almeno 2 lettere)" value={aliasQuery} onChange={(e) => setAliasQuery(e.target.value)} />
            {aliasQuery.trim().length < 2 ? (
              <p className="text-xs text-muted-foreground">Cerca un alias per decidere chi lo vede oltre a te.</p>
            ) : (
              <ul className="max-h-[32rem] space-y-2 overflow-y-auto">
                {shownAliases.length === 0 && <li className="text-xs text-muted-foreground">Nessun alias trovato.</li>}
                {shownAliases.map((a) => {
                  const linked = managers.filter((m) => a.managerIds.includes(m.id));
                  const q = (linkQuery[a.aliasId] ?? "").trim().toLowerCase();
                  const candidates = q.length >= 2
                    ? managers.filter((m) => !a.managerIds.includes(m.id) && m.email.toLowerCase().includes(q))
                    : [];
                  return (
                    <li key={a.aliasId} className="space-y-2 rounded-md border border-border px-3 py-2 text-sm">
                      <p className="truncate font-medium">{a.address}</p>
                      <div className="flex flex-wrap gap-1">
                        {linked.length === 0 && <span className="text-xs text-muted-foreground">Lo vedi solo tu.</span>}
                        {linked.map((m) => (
                          <span key={m.id} className="flex max-w-full items-center gap-1 rounded-full border border-primary/50 bg-primary/10 px-2 py-0.5 text-xs">
                            <span className="truncate">{m.email}</span>
                            <button type="button" aria-label={`Scollega ${m.email}`} disabled={busy === `${a.aliasId}:${m.id}`} onClick={() => void toggleShare(a, m.id, false)}>
                              <X className="size-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <Input
                        placeholder={managers.length ? "Cerca Manager da collegare" : "Approva prima un Manager"}
                        disabled={managers.length === 0}
                        value={linkQuery[a.aliasId] ?? ""}
                        onChange={(e) => setLinkQuery((p) => ({ ...p, [a.aliasId]: e.target.value }))}
                      />
                      {candidates.map((m) => (
                        <div key={m.id} className="flex items-center justify-between gap-2 text-xs">
                          <span className="min-w-0 truncate">{m.email}</span>
                          <Button size="sm" disabled={busy === `${a.aliasId}:${m.id}`} onClick={() => { void toggleShare(a, m.id, true); setLinkQuery((p) => ({ ...p, [a.aliasId]: "" })); }}>
                            <Link2 className="size-4" /> Collega
                          </Button>
                        </div>
                      ))}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
