import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Loader2, ShieldAlert, ShieldCheck, Users } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { PLANS, PLAN_LIST, type PlanTier } from "@/lib/plans";
import { TranslationsSection } from "@/components/admin/TranslationsSection";
import { CccNewsSection } from "@/components/admin/CccNewsSection";
import { WarrantCanarySection } from "@/components/admin/WarrantCanarySection";
import { PendingApprovalsSection } from "@/components/admin/PendingApprovalsSection";
import { DailyMaintenanceSection } from "@/components/admin/DailyMaintenanceSection";
import { SpamRulesSection } from "@/components/admin/SpamRulesSection";
import { StatsSection } from "@/components/admin/StatsSection";
import { MailManagerSection } from "@/components/admin/MailManagerSection";
import { AuthorityMetadataSection } from "@/components/admin/AuthorityMetadataSection";
import { SharedAliasesSection } from "@/components/admin/SharedAliasesSection";
import { UserAdminActions } from "@/components/admin/UserAdminActions";
import { AdminAuditSection } from "@/components/admin/AdminAuditSection";
import { useServerFn } from "@tanstack/react-start";
import { adminInviteUser, adminSetPlan, adminSetRole, adminSuspendedIds, adminProfileDirectory } from "@/lib/admin-users.functions";
import { Download, UserPlus } from "lucide-react";

type RoleKind = "user" | "manager" | "admin";
const SELECT_CLS = "h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground";



export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({
    meta: [
      { title: "Pannello admin — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Pannello di amministrazione MAILCRIPTY: gestione utenti, piani di spazio e ruoli.",
      },
      { property: "og:title", content: "Pannello admin — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Gestisci utenti, piani Free/Pro/Top e permessi amministratore.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminPage,
});

type Row = {
  id: string;
  email: string;
  created_at: string;
  tier: PlanTier;
  expiresAt: string | null;
  isAdmin: boolean;
  role: RoleKind;
  suspended: boolean;
};

type DeletionLog = {
  id: string;
  email: string | null;
  status: string;
  ip: string | null;
  user_agent: string | null;
  created_at: string;
};

function AdminPage() {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [deletions, setDeletions] = useState<DeletionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [selfId, setSelfId] = useState<string | null>(null);
  const [planF, setPlanF] = useState<"all" | PlanTier>("all");
  const [roleF, setRoleF] = useState<"all" | RoleKind>("all");
  const [statusF, setStatusF] = useState<"all" | "active" | "suspended" | "expired">("all");
  const [inviteEmail, setInviteEmail] = useState("");
  const [auditKey, setAuditKey] = useState(0);
  const setPlanFn = useServerFn(adminSetPlan);
  const setRoleFn = useServerFn(adminSetRole);
  const inviteFn = useServerFn(adminInviteUser);
  const suspendedFn = useServerFn(adminSuspendedIds);
  const directoryFn = useServerFn(adminProfileDirectory);

  const load = useCallback(async () => {
    const { data: sess } = await supabase.auth.getSession();
    const uid = sess.session?.user.id;
    if (!uid) return;
    setSelfId(uid);

    const { data: myRoles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", uid);
    const admin = (myRoles ?? []).some((r) => r.role === "admin");
    setIsAdmin(admin);
    if (!admin) {
      setLoading(false);
      return;
    }

    const profiles: { id: string; email: string; created_at: string }[] = [];
    let after: string | null = null;
    while (true) {
      const page = await directoryFn({ data: { after } });
      if (!page.profiles.length) break;
      profiles.push(...page.profiles);
      after = page.profiles[page.profiles.length - 1]!.id;
    }
    profiles.sort((a, b) => a.created_at.localeCompare(b.created_at));
    const [{ data: plans }, { data: roles }, { data: logs }] =
      await Promise.all([
        supabase.from("user_plans").select("user_id, plan, expires_at"),
        supabase.from("user_roles").select("user_id, role"),
        supabase
          .from("account_deletion_logs")
          .select("id, email, status, ip, user_agent, created_at")
          .order("created_at", { ascending: false })
          .limit(100),
      ]);

    setDeletions((logs ?? []) as DeletionLog[]);
    const suspendedSet = new Set((await suspendedFn().catch(() => ({ ids: [] as string[] }))).ids);
    setAuditKey((k) => k + 1);
    const managerSet = new Set(
      (roles ?? []).filter((r) => r.role === "manager").map((r) => r.user_id),
    );

    const planMap = new Map((plans ?? []).map((p) => [p.user_id, p]));
    const adminSet = new Set(
      (roles ?? []).filter((r) => r.role === "admin").map((r) => r.user_id),
    );

    setRows(
      (profiles ?? []).map((p) => {
        const plan = planMap.get(p.id);
        const active =
          plan && (!plan.expires_at || new Date(plan.expires_at) > new Date())
            ? (plan.plan as PlanTier)
            : "free";
        return {
          id: p.id,
          email: p.email,
          created_at: p.created_at,
          tier: active,
          expiresAt: plan?.expires_at ?? null,
          isAdmin: adminSet.has(p.id),
          role: (adminSet.has(p.id) ? "admin" : managerSet.has(p.id) ? "manager" : "user") as RoleKind,
          suspended: suspendedSet.has(p.id),
        };
      }),
    );
    setLoading(false);
  }, [suspendedFn, directoryFn]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = Date.now();
    return rows.filter((r) => {
      if (q && !r.email.toLowerCase().includes(q)) return false;
      if (planF !== "all" && r.tier !== planF) return false;
      if (roleF !== "all" && r.role !== roleF) return false;
      const expired = !!r.expiresAt && new Date(r.expiresAt).getTime() < now;
      if (statusF === "suspended" && !r.suspended) return false;
      if (statusF === "active" && (r.suspended || expired)) return false;
      if (statusF === "expired" && !expired) return false;
      return true;
    });
  }, [rows, query, planF, roleF, statusF]);

  const exportCsv = () => {
    const esc = (raw: string) => {
      const v = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
      return `"${v.replace(/"/g, '""')}"`;
    };
    const lines = [
      ["email", "registrato", "piano", "scadenza", "ruolo", "stato"].join(","),
      ...filtered.map((r) =>
        [r.email, r.created_at, r.tier, r.expiresAt ?? "", r.role, r.suspended ? "sospeso" : "attivo"].map(esc).join(","),
      ),
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `mailcripty-utenti-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const invite = async () => {
    try {
      await inviteFn({ data: { email: inviteEmail } });
      toast.success("Invito inviato", { description: inviteEmail });
      setInviteEmail("");
      void load();
    } catch (e) {
      toast.error("Invito non riuscito", { description: (e as Error).message });
    }
  };

  const setRole = async (row: Row, role: RoleKind) => {
    setBusy(row.id);
    try {
      await setRoleFn({ data: { userId: row.id, role } });
      toast.success("Ruolo aggiornato");
      void load();
    } catch (e) {
      toast.error("Modifica ruolo non riuscita", { description: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };

  const stats = useMemo(
    () => ({
      total: rows.length,
      free: rows.filter((r) => r.tier === "free").length,
      pro: rows.filter((r) => r.tier === "pro").length,
      top: rows.filter((r) => r.tier === "top").length,
    }),
    [rows],
  );

  const showPlan = (tier: "all" | PlanTier) => {
    setQuery("");
    setRoleF("all");
    setStatusF("all");
    setPlanF(tier);
    document.getElementById("elenco-utenti")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const setPlan = async (userId: string, tier: PlanTier) => {
    setBusy(userId);
    try {
      await setPlanFn({
        data: {
          userId,
          tier,
          expiresAt: tier === "free" ? null : new Date(Date.now() + 365 * 86400000).toISOString(),
        },
      });
      toast.success(`Piano aggiornato: ${PLANS[tier].name}`);
      void load();
    } catch (e) {
      toast.error("Aggiornamento piano non riuscito", { description: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4">
        <Logo size={56} />
        <p className="inline-flex items-center gap-2 font-mono text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Carico il pannello…
        </p>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <ShieldAlert className="size-10 text-destructive" />
        <h1 className="text-2xl font-semibold">Accesso riservato</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          Questa area è visibile solo agli amministratori di MAILCRIPTY.
        </p>
        <Button onClick={() => navigate({ to: "/mailcripty" })}>Torna alla cassetta postale</Button>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <Logo size={36} withWordmark />
            <span className="rounded-full border border-border bg-surface-raised px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
              admin
            </span>
          </div>
          <Link
            to="/mailcripty"
            className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground"
          >
            Cassetta Postale
          </Link>
        </div>
      </header>

      <main className="grid-lines flex-1">
        <div className="mx-auto w-full max-w-6xl px-6 py-10">
          <h1 className="text-2xl font-semibold">Pannello di amministrazione</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Gestisci utenti, piani di spazio e permessi. Nessun contenuto delle email è
            accessibile: restano cifrati end-to-end.
          </p>

          <StatsSection />

          <div className="mt-6 grid grid-cols-4 gap-2 sm:gap-3" aria-label="Filtra utenti per piano">
            {[
              { label: "Utenti", value: stats.total, tier: "all" as const, icon: Users },
              { label: "Free", value: stats.free, tier: "free" as const, icon: ShieldCheck },
              { label: "Pro", value: stats.pro, tier: "pro" as const, icon: ShieldCheck },
              { label: "Top", value: stats.top, tier: "top" as const, icon: ShieldCheck },
            ].map((s) => {
              const active = planF === s.tier;
              return (
                <button
                  key={s.label}
                  type="button"
                  aria-pressed={active}
                  aria-label={s.tier === "all" ? "Mostra tutti gli utenti" : `Mostra utenti ${s.label}`}
                  onClick={() => showPlan(s.tier)}
                  className={`panel min-w-0 cursor-pointer p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:p-4 ${
                    active ? "border-primary bg-primary/10" : "hover:border-primary/60 hover:bg-surface-raised"
                  }`}
                >
                  <span className="block truncate font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                    {s.label}
                  </span>
                  <span className="mt-1 block text-xl font-semibold sm:text-2xl">{s.value}</span>
                </button>
              );
            })}
          </div>

          <div id="elenco-utenti" className="mt-8 panel scroll-mt-6 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Input
                placeholder="Cerca per email…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-8 max-w-[220px]"
              />
              <select aria-label="Filtro piano" className={SELECT_CLS} value={planF} onChange={(e) => setPlanF(e.target.value as typeof planF)}>
                <option value="all">Tutti i piani</option>
                {PLAN_LIST.map((p) => <option key={p.tier} value={p.tier}>{p.name}</option>)}
              </select>
              <select aria-label="Filtro ruolo" className={SELECT_CLS} value={roleF} onChange={(e) => setRoleF(e.target.value as typeof roleF)}>
                <option value="all">Tutti i ruoli</option>
                <option value="admin">Admin</option>
                <option value="manager">Manager</option>
                <option value="user">Standard</option>
              </select>
              <select aria-label="Filtro stato" className={SELECT_CLS} value={statusF} onChange={(e) => setStatusF(e.target.value as typeof statusF)}>
                <option value="all">Tutti gli stati</option>
                <option value="active">Attivi</option>
                <option value="suspended">Sospesi</option>
                <option value="expired">Scaduti</option>
              </select>
              <Button size="sm" variant="outline" onClick={exportCsv}>
                <Download className="size-4" /> CSV
              </Button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Input
                type="email"
                placeholder="Email da invitare…"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="h-8 max-w-[260px]"
              />
              <Button size="sm" disabled={!inviteEmail.includes("@")} onClick={invite}>
                <UserPlus className="size-4" /> Invita utente
              </Button>
              <span className="text-xs text-muted-foreground">{filtered.length} di {rows.length} utenti</span>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-border text-left font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    <th className="py-2 pr-3">Utente</th>
                    <th className="py-2 pr-3">Registrato</th>
                    <th className="py-2 pr-3">Piano</th>
                    <th className="py-2 pr-3">Scadenza</th>
                    <th className="py-2 pr-3">Ruolo</th>
                    <th className="py-2 text-right">Azioni</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id} className="border-b border-border/60">
                      <td className="max-w-[220px] py-2 pr-3 font-mono text-xs break-all">
                        {r.email}
                        {r.suspended && (
                          <span className="ml-1 rounded bg-destructive/15 px-1.5 py-0.5 text-[10px] text-destructive">sospeso</span>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-xs text-muted-foreground">
                        {new Date(r.created_at).toLocaleDateString("it-IT")}
                      </td>
                      <td className="py-2 pr-3">
                        <select
                          aria-label={`Piano di ${r.email}`}
                          className={`${SELECT_CLS} max-w-[120px]`}
                          value={r.tier}
                          disabled={busy === r.id}
                          onChange={(e) => setPlan(r.id, e.target.value as PlanTier)}
                        >
                          {PLAN_LIST.map((p) => <option key={p.tier} value={p.tier}>{p.name}</option>)}
                        </select>
                      </td>
                      <td className="py-2 pr-3 text-xs text-muted-foreground">
                        {r.expiresAt ? new Date(r.expiresAt).toLocaleDateString("it-IT") : "—"}
                      </td>
                      <td className="py-2 pr-3">
                        <select
                          aria-label={`Ruolo di ${r.email}`}
                          className={SELECT_CLS}
                          value={r.role}
                          disabled={busy === r.id || r.id === selfId}
                          onChange={(e) => setRole(r, e.target.value as RoleKind)}
                        >
                          <option value="user">Standard</option>
                          <option value="manager">Manager</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="py-2 text-right">
                        <UserAdminActions
                          row={{ id: r.id, email: r.email, tier: r.tier, suspended: r.suspended, isSelf: r.id === selfId }}
                          onChanged={() => void load()}
                        />
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-muted-foreground">
                        Nessun utente trovato.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <AdminAuditSection refreshKey={auditKey} />

          <div className="mt-8 panel p-5">
            <h2 className="text-lg font-semibold">Log eliminazioni account</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Registro delle cancellazioni definitive richieste dagli utenti (ultime 100).
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-border text-left font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    <th className="py-2 pr-4">Data</th>
                    <th className="py-2 pr-4">Email</th>
                    <th className="py-2 pr-4">Esito</th>
                    <th className="py-2 pr-4">IP</th>
                    <th className="py-2">Dispositivo</th>
                  </tr>
                </thead>
                <tbody>
                  {deletions.map((d) => (
                    <tr key={d.id} className="border-b border-border/60">
                      <td className="py-3 pr-4 text-muted-foreground">
                        {new Date(d.created_at).toLocaleString("it-IT")}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">{d.email ?? "—"}</td>
                      <td className="py-3 pr-4">{d.status}</td>
                      <td className="py-3 pr-4 font-mono text-xs">{d.ip ?? "—"}</td>
                      <td className="max-w-[280px] truncate py-3 text-xs text-muted-foreground">
                        {d.user_agent ?? "—"}
                      </td>
                    </tr>
                  ))}
                  {deletions.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-muted-foreground">
                        Nessuna eliminazione registrata.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-mono text-sm uppercase tracking-[0.16em] text-muted-foreground">
                App desktop
              </p>
              <p className="text-xs text-muted-foreground">
                Carica i pacchetti Windows/macOS/Linux e pubblica manualmente un aggiornamento.
              </p>
            </div>
            <Link to="/admin/versioni">
              <Button size="sm">Gestisci versioni</Button>
            </Link>
          </div>

          <SharedAliasesSection />

          <MailManagerSection
            accounts={filtered.map((r) => ({ id: r.id, email: r.email }))}
          />

          <AuthorityMetadataSection />

          <CccNewsSection />
          <WarrantCanarySection />
          <PendingApprovalsSection />
          <DailyMaintenanceSection />

          <SpamRulesSection />

          <TranslationsSection />


        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
