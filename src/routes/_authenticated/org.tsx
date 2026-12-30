import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  addOrgDomain,
  addOrgMember,
  getMyOrganizations,
  removeOrgMember,
  setOrgDomainStatus,
  setOrgMemberStatus,
  type OrgSummary,
} from "@/lib/org.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import {
  Building2,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  Mail,
  Plus,
  Trash2,
  UserPlus,
  XCircle,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/org")({
  head: () => ({
    meta: [
      { title: "Pannello aziendale — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Gestisci il dominio aziendale su MailCripty: domini, record DNS, membri e indirizzi del team.",
      },
      { property: "og:title", content: "Pannello aziendale — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Domini aziendali, membri e indirizzi del team su MailCripty.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OrgPage,
});

function DomainStatus({ status }: { status: string }) {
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

function OrgCard({ org, onChanged }: { org: OrgSummary; onChanged: () => void }) {
  const isAdmin = org.myRole === "org_admin";
  const runAddDomain = useServerFn(addOrgDomain);
  const runAddMember = useServerFn(addOrgMember);
  const runMemberStatus = useServerFn(setOrgMemberStatus);
  const runRemoveMember = useServerFn(removeOrgMember);
  const runDomainStatus = useServerFn(setOrgDomainStatus);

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

  return (
    <section className="panel p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Building2 className="size-4 text-primary" /> {org.name}
        </h2>
        <span className="text-xs text-muted-foreground">
          Il tuo ruolo: {isAdmin ? "amministratore aziendale" : "membro"}
        </span>
      </div>

      <div className="mt-5 space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Globe className="size-4 text-primary" /> Domini
        </h3>
        {org.domains.length === 0 && (
          <p className="text-xs text-muted-foreground">Nessun dominio collegato.</p>
        )}
        <ul className="space-y-2">
          {org.domains.map((d) => (
            <li
              key={d.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2"
            >
              <div>
                <p className="font-mono text-sm">{d.domain}</p>
                <DomainStatus status={d.status} />
              </div>
              {isAdmin && d.status !== "active" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 gap-1 text-xs"
                  disabled={busy}
                  onClick={() =>
                    void guard(
                      () =>
                        runDomainStatus({ data: { domainId: d.id, status: "active" } }),
                      "Dominio attivato",
                    )
                  }
                >
                  Attiva dopo verifica DNS
                </Button>
              )}
            </li>
          ))}
        </ul>

        {org.domains.some((d) => d.status === "pending") && (
          <div className="rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground">Record DNS da configurare</p>
            <p className="mt-1">
              Per ricevere la posta su MailCripty punta i record MX del dominio al nostro
              instradamento e aggiungi SPF/DKIM/DMARC. I valori esatti vengono forniti durante
              l'attivazione; finché i record non risultano propagati il dominio resta in attesa.
            </p>
          </div>
        )}

        {isAdmin && (
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-56 flex-1 space-y-1">
              <Label htmlFor={`dom-${org.id}`}>Nuovo dominio</Label>
              <Input
                id={`dom-${org.id}`}
                placeholder="azienda.it"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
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

      <div className="mt-6 space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Mail className="size-4 text-primary" /> Membri ({org.members.length})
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
                  {m.status === "active"
                    ? "attivo"
                    : m.status === "pending"
                      ? "in attesa"
                      : "sospeso"}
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
                placeholder="account@esistente.it"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
              />
            </div>
            <div className="min-w-52 flex-1 space-y-1">
              <Label htmlFor={`addr-${org.id}`}>Indirizzo aziendale</Label>
              <Input
                id={`addr-${org.id}`}
                placeholder={`nome@${org.domains[0]?.domain ?? "azienda.it"}`}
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

function OrgPage() {
  const load = useServerFn(getMyOrganizations);
  const [orgs, setOrgs] = useState<OrgSummary[] | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await load();
      setOrgs(res.orgs);
    } catch (e) {
      toast.error("Organizzazioni non caricate", {
        description: e instanceof Error ? e.message : String(e),
      });
      setOrgs([]);
    }
  }, [load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/70 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <Logo size={38} />
            <div>
              <p className="font-mono text-sm font-semibold tracking-[0.18em]">MAILCRIPTY</p>
              <p className="text-xs text-muted-foreground">Pannello aziendale</p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/mailcripty">Torna alla casella</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-6 py-8">
        {orgs === null ? (
          <div className="flex justify-center py-16">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        ) : orgs.length === 0 ? (
          <section className="panel p-6 text-sm text-muted-foreground">
            Il tuo account non fa parte di nessuna organizzazione. I domini aziendali sono
            disponibili con il piano Enterprise: contatta l'amministratore della tua organizzazione
            o il supporto MailCripty.
          </section>
        ) : (
          orgs.map((o) => <OrgCard key={o.id} org={o} onChanged={() => void refresh()} />)
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
