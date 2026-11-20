import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, UserCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  adminSetAliasShare,
  adminSetManager,
  adminSharedAliasOverview,
  type ManagerCandidate,
  type SharedAliasRow,
} from "@/lib/shared-aliases.functions";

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
  const shownUsers = useMemo(
    () => users.filter((u) => u.email.toLowerCase().includes(userQuery.trim().toLowerCase())),
    [users, userQuery],
  );
  const shownAliases = useMemo(
    () => aliases.filter((a) => a.address.includes(aliasQuery.trim().toLowerCase())),
    [aliases, aliasQuery],
  );

  const toggleManager = async (u: ManagerCandidate) => {
    setBusy(u.id);
    try {
      await setManager({ data: { userId: u.id, manager: !u.isManager } });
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
            <Input placeholder="Cerca account" value={userQuery} onChange={(e) => setUserQuery(e.target.value)} />
            <ul className="max-h-80 space-y-1 overflow-y-auto">
              {shownUsers.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm">
                  <span className="min-w-0 truncate">{u.email}</span>
                  <Button
                    size="sm"
                    variant={u.isManager ? "outline" : "default"}
                    disabled={busy === u.id}
                    onClick={() => void toggleManager(u)}
                  >
                    {u.isManager ? "Revoca" : (<><UserCheck className="size-4" /> Approva</>)}
                  </Button>
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0 space-y-2">
            <p className="text-sm font-semibold">I tuoi alias ({aliases.length})</p>
            <Input placeholder="Cerca alias" value={aliasQuery} onChange={(e) => setAliasQuery(e.target.value)} />
            {managers.length === 0 ? (
              <p className="text-xs text-muted-foreground">Approva almeno un Manager per condividere gli alias.</p>
            ) : (
              <ul className="max-h-80 space-y-2 overflow-y-auto">
                {shownAliases.map((a) => (
                  <li key={a.aliasId} className="rounded-md border border-border px-3 py-2 text-sm">
                    <p className="truncate font-medium">{a.address}</p>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                      {managers.map((m) => {
                        const checked = a.managerIds.includes(m.id);
                        return (
                          <label key={m.id} className="flex min-w-0 items-center gap-2 text-xs">
                            <Checkbox
                              checked={checked}
                              disabled={busy === `${a.aliasId}:${m.id}`}
                              onCheckedChange={(v) => void toggleShare(a, m.id, v === true)}
                            />
                            <span className="truncate">{m.email}</span>
                          </label>
                        );
                      })}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
