import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  addOrgDomain,
  addOrgMember,
  checkDomainDns,
  createOrganization,
  getMyOrganizations,
  removeOrgDomain,
  removeOrgMember,
  setOrgDomainStatus,
  setOrgMemberStatus,
  listMyMailboxes,
  setMyAliasActive,
  type MyMailbox,
  type DnsCheck,
  type OrgSummary,
} from "@/lib/org.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { groupCompanyMailboxes } from "@/lib/company-mailboxes";
import {
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  Globe,
  Inbox,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  Trash2,
  UserPlus,
  XCircle,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/azienda")({
  head: () => ({
    meta: [
      { title: "Dashboard domini aziendali — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Aggiungi il dominio della tua azienda a MailCripty, configura i record DNS, verifica la propagazione e gestisci gli indirizzi del team.",
      },
      { property: "og:title", content: "Dashboard domini aziendali — MAILCRIPTY" },
      {
        property: "og:description",
        content:
          "Domini aziendali, record DNS verificati in tempo reale e controllo degli indirizzi del team.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DomainsDashboard,
});

const MAIL_WORKER = "damp-firefly-9d9f";

type DnsRow = { type: string; name: string; value: string; priority?: string };

function dnsRowsFor(domain: string): DnsRow[] {
  return [
    { type: "MX", name: domain, value: "route1.mx.cloudflare.net", priority: "95" },
    { type: "MX", name: domain, value: "route2.mx.cloudflare.net", priority: "81" },
    { type: "MX", name: domain, value: "route3.mx.cloudflare.net", priority: "1" },
    { type: "TXT", name: domain, value: "v=spf1 include:_spf.mx.cloudflare.net ~all" },
    { type: "TXT", name: `_dmarc.${domain}`, value: "v=DMARC1; p=quarantine; rua=mailto:postmaster@" + domain },
  ];
}

function StatusPill({ status }: { status: string }) {
  if (status === "active")
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-500">
        <CheckCircle2 className="size-3.5" /> Attivo
      </span>
    );
  if (status === "suspended")
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-destructive">
        <XCircle className="size-3.5" /> Sospeso
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-500">
      <Clock className="size-3.5" /> In attesa di verifica
    </span>
  );
}

function CopyValue({ value }: { value: string }) {
  return (
    <button
      type="button"
      className="inline-flex max-w-full items-center gap-1 rounded bg-surface px-2 py-1 text-left font-mono text-xs hover:bg-muted"
      onClick={() => {
        void navigator.clipboard.writeText(value);
        toast.success("Copiato");
      }}
    >
      <span className="truncate">{value}</span>
      <Copy className="size-3 shrink-0 opacity-60" />
    </button>
  );
}

function CheckLine({ label, ok, found }: { label: string; ok: boolean; found: string[] }) {
  return (
    <div className="flex items-start gap-2 text-xs">
      {ok ? (
        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
      ) : (
        <XCircle className="mt-0.5 size-3.5 shrink-0 text-destructive" />
      )}
      <div className="min-w-0">
        <p className="font-medium">{label}</p>
        <p className="truncate text-muted-foreground">
          {found.length ? found.join(" · ") : "nessun record trovato"}
        </p>
      </div>
    </div>
  );
}

function DomainBlock({
  domain,
  mailboxes,
  busyMailbox,
  onToggleMailbox,
  isAdmin,
  busy,
  onActivate,
  onSuspend,
  onRemove,
}: {
  domain: OrgSummary["domains"][number];
  mailboxes: MyMailbox[];
  busyMailbox: string | null;
  onToggleMailbox: (mailbox: MyMailbox) => void;
  isAdmin: boolean;
  busy: boolean;
  onActivate: () => void;
  onSuspend: () => void;
  onRemove: () => void;
}) {
  const runCheck = useServerFn(checkDomainDns);
  const [check, setCheck] = useState<DnsCheck | null>(null);
  const [checking, setChecking] = useState(false);

  const verify = useCallback(async () => {
    setChecking(true);
    try {
      const res = await runCheck({ data: { domain: domain.domain } });
      setCheck(res);
      if (res.allOk) toast.success("Record DNS corretti");
      else toast.warning("Alcuni record DNS mancano ancora");
    } catch (e) {
      toast.error("Verifica non riuscita", {
        description: e instanceof Error ? e.message : String(e),
      });
    } finally {
      setChecking(false);
    }
  }, [domain.domain, runCheck]);

  return (
    <li className="rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="break-all font-mono text-sm">{domain.domain}</p>
          <StatusPill status={domain.status} />
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1 text-xs"
            disabled={checking}
            onClick={() => void verify()}
          >
            {checking ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
            Verifica DNS
          </Button>
          {isAdmin && domain.status !== "active" && (
            <Button size="sm" className="h-7 text-xs" disabled={busy} onClick={onActivate}>
              Attiva dominio
            </Button>
          )}
          {isAdmin && domain.status === "active" && (
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              disabled={busy}
              onClick={onSuspend}
            >
              Sospendi
            </Button>
          )}
          {isAdmin && (
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs text-destructive"
              disabled={busy}
              onClick={onRemove}
            >
              <Trash2 className="size-3.5" />
            </Button>
          )}
        </div>
      </div>

      {check && (
        <div className="mt-3 grid gap-2 rounded-md border border-border/60 bg-surface p-3 sm:grid-cols-2">
          <CheckLine label="Ricezione posta (MX)" ok={check.mx.ok} found={check.mx.found} />
          <CheckLine label="Autorizzazione invio (SPF)" ok={check.spf.ok} found={check.spf.found} />
          <CheckLine label="Protezione mittente (DMARC)" ok={check.dmarc.ok} found={check.dmarc.found} />
          <CheckLine label="Firma (DKIM)" ok={check.dkim.ok} found={check.dkim.found} />
        </div>
      )}

      <details className="mt-3 text-xs" open={domain.status !== "active"}>
        <summary className="cursor-pointer font-medium">Record DNS da inserire</summary>
        <div className="mt-2 space-y-2">
          {dnsRowsFor(domain.domain).map((r, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <span className="w-10 shrink-0 font-mono text-[11px] text-muted-foreground">{r.type}</span>
              <CopyValue value={r.name} />
              <CopyValue value={r.value} />
              {r.priority && (
                <span className="text-[11px] text-muted-foreground">priorità {r.priority}</span>
              )}
            </div>
          ))}
          <p className="text-muted-foreground">
            Poi nel pannello Cloudflare del dominio: <strong>Email → Email Routing</strong>, regola{" "}
            <strong>Catch-all</strong> con azione «Invia a un Worker» →{" "}
            <span className="font-mono">{MAIL_WORKER}</span>. Il record DKIM
            (<span className="font-mono">cf2024-1._domainkey</span>) viene creato automaticamente da
            Cloudflare all'attivazione di Email Routing.
          </p>
        </div>
      </details>

      <div className="mt-4 space-y-2 border-t border-border pt-3">
        <h5 className="flex items-center gap-2 text-xs font-semibold">
          <Mail className="size-3.5 shrink-0 text-primary" /> Caselle associate
          <span className="font-normal text-muted-foreground">({mailboxes.length})</span>
        </h5>
        {mailboxes.length ? (
          <MailboxList boxes={mailboxes} busy={busyMailbox} onToggle={onToggleMailbox} embedded />
        ) : (
          <p className="text-xs text-muted-foreground">Nessuna casella associata a questo dominio.</p>
        )}
      </div>
    </li>
  );
}

function OrgPanel({ org, mailboxes, mailboxesByDomain, busyMailbox, onToggleMailbox, onChanged }: {
  org: OrgSummary;
  mailboxes: MyMailbox[];
  mailboxesByDomain: Map<string, MyMailbox[]>;
  busyMailbox: string | null;
  onToggleMailbox: (mailbox: MyMailbox) => void;
  onChanged: () => void;
}) {
  const isAdmin = org.myRole === "org_admin";
  const runAddDomain = useServerFn(addOrgDomain);
  const runRemoveDomain = useServerFn(removeOrgDomain);
  const runDomainStatus = useServerFn(setOrgDomainStatus);
  const runAddMember = useServerFn(addOrgMember);
  const runMemberStatus = useServerFn(setOrgMemberStatus);
  const runRemoveMember = useServerFn(removeOrgMember);

  const [domain, setDomain] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberAddress, setMemberAddress] = useState("");
  const [busy, setBusy] = useState(false);

  const guard = async (fn: () => Promise<unknown>, ok: string | ((result: unknown) => string)) => {
    setBusy(true);
    try {
      const result = await fn();
      toast.success(typeof ok === "string" ? ok : ok(result));
      onChanged();
    } catch (e) {
      toast.error("Operazione non riuscita", {
        description: e instanceof Error ? e.message : String(e),
      });
    } finally {
      setBusy(false);
    }
  };

  const activeDomains = org.domains.filter((d) => d.status === "active").length;

  return (
    <section className="panel space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Building2 className="size-4 text-primary" /> {org.name}
        </h2>
        <span className="text-xs text-muted-foreground">
          {isAdmin ? "amministratore aziendale" : "membro"} · {activeDomains}/{org.domains.length}{" "}
          domini attivi · {org.members.length} membri
        </span>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Mail className="size-4 text-primary" /> Caselle e domini
          </h3>
          <span className="text-xs text-muted-foreground">
            {mailboxes.length} caselle · {org.domains.length} domini
          </span>
        </div>

        <div className="space-y-3">
          <h4 className="flex items-center gap-2 text-sm font-semibold">
            <Globe className="size-4 text-primary" /> Domini collegati
          </h4>
          {org.domains.length === 0 && (
            <p className="text-xs text-muted-foreground">Nessun dominio collegato.</p>
          )}
          <ul className="space-y-3">
            {org.domains.map((d) => (
              <DomainBlock
                key={d.id}
                domain={d}
                mailboxes={mailboxesByDomain.get(d.id) ?? []}
                busyMailbox={busyMailbox}
                onToggleMailbox={onToggleMailbox}
                isAdmin={isAdmin}
                busy={busy}
                onActivate={() =>
                  void guard(
                    () => runDomainStatus({ data: { domainId: d.id, status: "active" } }),
                    "Dominio attivato",
                  )
                }
                onSuspend={() =>
                  void guard(
                    () => runDomainStatus({ data: { domainId: d.id, status: "suspended" } }),
                    "Dominio sospeso",
                  )
                }
                onRemove={() =>
                  void guard(() => runRemoveDomain({ data: { domainId: d.id } }), "Dominio rimosso")
                }
              />
            ))}
          </ul>

          {isAdmin && (
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-56 flex-1 space-y-1">
                <Label htmlFor={`dom-${org.id}`}>Nuovo dominio</Label>
                <Input
                  id={`dom-${org.id}`}
                  placeholder="azienda.it"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && domain.trim())
                      void guard(async () => {
                        await runAddDomain({ data: { orgId: org.id, domain: domain.trim() } });
                        setDomain("");
                      }, "Dominio aggiunto: configura i DNS");
                  }}
                />
              </div>
              <Button
                size="sm"
                className="gap-1"
                disabled={busy || !domain.trim()}
                onClick={() =>
                  void guard(async () => {
                    await runAddDomain({ data: { orgId: org.id, domain: domain.trim() } });
                    setDomain("");
                  }, "Dominio aggiunto: configura i DNS")
                }
              >
                <Plus className="size-3.5" /> Aggiungi dominio
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Mail className="size-4 text-primary" /> Membri e indirizzi
        </h3>
        <ul className="space-y-2">
          {org.members.map((m) => (
            <li
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2"
            >
              <div>
                <p className="font-mono text-sm">{m.address}</p>
                <p className="text-xs text-muted-foreground">
                  {m.email ?? m.user_id} · {m.role === "org_admin" ? "amministratore" : "membro"} ·{" "}
                  {m.status === "active" ? "attivo" : m.status === "pending" ? "in attesa" : "sospeso"}
                </p>
              </div>
              {isAdmin && (
                <div className="flex items-center gap-1">
                  {m.status !== "active" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs"
                      disabled={busy}
                      onClick={() =>
                        void guard(
                          () =>
                            runMemberStatus({
                              data: { memberId: m.id, orgId: org.id, status: "active" },
                            }),
                          "Membro attivato",
                        )
                      }
                    >
                      Attiva
                    </Button>
                  )}
                  {m.status === "active" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs"
                      disabled={busy}
                      onClick={() =>
                        void guard(
                          () =>
                            runMemberStatus({
                              data: { memberId: m.id, orgId: org.id, status: "suspended" },
                            }),
                          "Membro sospeso",
                        )
                      }
                    >
                      Sospendi
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs text-destructive"
                    disabled={busy}
                    onClick={() =>
                      void guard(
                        () => runRemoveMember({ data: { memberId: m.id, orgId: org.id } }),
                        "Membro rimosso",
                      )
                    }
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>

        {isAdmin && (
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-52 flex-1 space-y-1">
              <Label htmlFor={`mem-${org.id}`}>Email account MailCripty</Label>
              <Input
                id={`mem-${org.id}`}
                placeholder="persona@mailcripty.com"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
              />
            </div>
            <div className="min-w-52 flex-1 space-y-1">
              <Label htmlFor={`addr-${org.id}`}>Indirizzo aziendale</Label>
              <Input
                id={`addr-${org.id}`}
                placeholder="nome@azienda.it"
                value={memberAddress}
                onChange={(e) => setMemberAddress(e.target.value)}
              />
            </div>
            <Button
              size="sm"
              className="gap-1"
              disabled={busy || !memberEmail.trim() || !memberAddress.trim()}
              onClick={() =>
                void guard(async () => {
                  const res = await runAddMember({
                    data: {
                      orgId: org.id,
                      email: memberEmail.trim(),
                      address: memberAddress.trim(),
                    },
                  });
                  setMemberEmail("");
                  setMemberAddress("");
                  return res.pending;
                }, (waiting) =>
                  waiting
                    ? "Richiesta inviata: l'indirizzo sarà attivo dopo l'approvazione di MailCripty"
                    : "Membro aggiunto")
              }
            >
              <UserPlus className="size-3.5" /> Aggiungi membro
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

function MailboxList({ boxes, busy, onToggle, embedded = false }: {
  boxes: MyMailbox[];
  busy: string | null;
  onToggle: (mailbox: MyMailbox) => void;
  embedded?: boolean;
}) {
  return (
      <ul className={embedded ? "divide-y divide-border" : "space-y-2"}>
        {boxes.map((b) => (
          <li
            key={b.address}
            className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 ${embedded ? "" : "rounded-md border border-border px-3"} ${b.isActive ? "" : "opacity-50"}`}
          >
            <div className="min-w-0">
              <p className="break-all font-mono text-sm">{b.address}</p>
              <p className="text-xs text-muted-foreground">
                {b.primary ? "indirizzo principale" : b.isActive ? "attiva" : "disattivata"}
                {b.lastActivity
                  ? ` · ultima attività ${new Date(b.lastActivity).toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" })}`
                  : " · mai usata"}
              </p>
            </div>
            {!b.primary && (
              <Button
                size="sm"
                variant={b.isActive ? "outline" : "default"}
                className="h-7 px-2 text-xs"
                disabled={busy !== null}
                onClick={() => onToggle(b)}
              >
                {busy === b.id ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : b.isActive ? (
                  "Disattiva"
                ) : (
                  "Attiva"
                )}
              </Button>
            )}
          </li>
        ))}
      </ul>
  );
}

function DomainsDashboard() {
  const runOrgs = useServerFn(getMyOrganizations);
  const runCreateOrg = useServerFn(createOrganization);
  const runList = useServerFn(listMyMailboxes);
  const runSet = useServerFn(setMyAliasActive);
  const [orgs, setOrgs] = useState<OrgSummary[]>([]);
  const [boxes, setBoxes] = useState<MyMailbox[]>([]);
  const [busyMailbox, setBusyMailbox] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [orgName, setOrgName] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await runOrgs();
      setOrgs(res.orgs);
    } catch (e) {
      toast.error("Impossibile caricare le aziende", {
        description: e instanceof Error ? e.message : String(e),
      });
    } finally {
      setLoading(false);
    }
  }, [runOrgs]);

  const loadBoxes = useCallback(async () => {
    try {
      const res = await runList();
      setBoxes(res.mailboxes);
    } catch (e) {
      toast.error("Impossibile caricare le caselle", {
        description: e instanceof Error ? e.message : String(e),
      });
    }
  }, [runList]);

  useEffect(() => {
    void load();
    void loadBoxes();
  }, [load, loadBoxes]);

  const toggleMailbox = async (box: MyMailbox) => {
    if (!box.id || busyMailbox !== null) return;
    setBusyMailbox(box.id);
    try {
      await runSet({ data: { id: box.id, active: !box.isActive } });
      toast.success(box.isActive ? "Casella disattivata" : "Casella attivata");
      window.dispatchEvent(new Event("mailcripty:addresses-changed"));
      await loadBoxes();
    } catch (e) {
      toast.error("Operazione non riuscita", {
        description: e instanceof Error ? e.message : String(e),
      });
    } finally {
      setBusyMailbox(null);
    }
  };

  const groupedBoxes = useMemo(() => groupCompanyMailboxes(boxes, orgs), [boxes, orgs]);

  const totals = useMemo(() => {
    const domains = orgs.flatMap((o) => o.domains);
    return {
      orgs: orgs.length,
      domains: domains.length,
      active: domains.filter((d) => d.status === "active").length,
      members: orgs.reduce((n, o) => n + o.members.length, 0),
    };
  }, [orgs]);

  const create = async () => {
    setCreating(true);
    try {
      await runCreateOrg({ data: { name: orgName.trim() } });
      setOrgName("");
      toast.success("Azienda creata");
      await load();
    } catch (e) {
      toast.error("Creazione non riuscita", {
        description: e instanceof Error ? e.message : String(e),
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-3">
            <Logo className="size-8" />
            <div>
              <p className="font-mono text-sm font-semibold tracking-[0.18em]">MAILCRIPTY</p>
              <p className="text-xs text-muted-foreground">Dashboard domini aziendali</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant="secondary">
              <Link to="/mailcripty">
                <Inbox className="size-4" /> Cassetta Postale
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/dashboard">Account</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-6 py-8">
        <div>
          <h1 className="text-xl font-semibold">Domini aziendali</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Collega il dominio della tua azienda, configura i record DNS, verifica che siano corretti
            e gestisci gli indirizzi del team.
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {[
            { label: "Aziende", value: totals.orgs },
            { label: "Domini", value: totals.domains },
            { label: "Domini attivi", value: totals.active },
            { label: "Membri", value: totals.members },
          ].map((s) => (
            <div key={s.label} className="panel p-3 sm:p-4">
              <p className="truncate text-[11px] leading-tight text-muted-foreground sm:text-xs">
                {s.label}
              </p>
              <p className="mt-1 text-xl font-semibold sm:text-2xl">{s.value}</p>
            </div>
          ))}
        </div>

        <p className="text-xs text-muted-foreground">
          Una casella disattivata non riceve né invia posta e sparisce dal menu Accounts, ma non
          viene cancellata: puoi riattivarla quando vuoi.
        </p>

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Caricamento…
          </div>
        ) : (
          <div className="space-y-6">
            {orgs.map((o) => (
              <OrgPanel
                key={o.id}
                org={o}
                mailboxes={groupedBoxes.byOrganization.get(o.id) ?? []}
                mailboxesByDomain={groupedBoxes.byDomain}
                busyMailbox={busyMailbox}
                onToggleMailbox={(box) => void toggleMailbox(box)}
                onChanged={() => { void load(); void loadBoxes(); }}
              />
            ))}

            {groupedBoxes.unassigned.length > 0 && (
              <section className="panel space-y-3 p-6">
                <h2 className="flex items-center gap-2 text-base font-semibold">
                  <Mail className="size-4 text-primary" /> Le mie caselle personali
                </h2>
                <MailboxList
                  boxes={groupedBoxes.unassigned}
                  busy={busyMailbox}
                  onToggle={(box) => void toggleMailbox(box)}
                />
              </section>
            )}

            <section className="panel space-y-3 p-6">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Plus className="size-4 text-primary" /> Nuova azienda
              </h2>
              <p className="text-xs text-muted-foreground">
                Crea un'azienda per collegare uno o più domini. Diventi automaticamente
                amministratore aziendale.
              </p>
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-56 flex-1 space-y-1">
                  <Label htmlFor="new-org">Nome azienda</Label>
                  <Input
                    id="new-org"
                    placeholder="Top Tickets Store"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && orgName.trim().length >= 2) void create();
                    }}
                  />
                </div>
                <Button
                  size="sm"
                  className="gap-1"
                  disabled={creating || orgName.trim().length < 2}
                  onClick={() => void create()}
                >
                  {creating ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
                  Crea azienda
                </Button>
              </div>
            </section>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
