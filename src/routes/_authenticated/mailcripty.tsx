import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { checkHandleAvailable } from "@/lib/directory.functions";
import { syncAliasContacts } from "@/lib/aliasContacts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { StorageMeter } from "@/components/plans/StorageMeter";
import { usePlan } from "@/hooks/usePlan";
import { useServerFn } from "@tanstack/react-start";
import { openCustomerPortal } from "@/utils/payments.functions";
import { InvoicesSection } from "@/components/billing/InvoicesSection";
import {
  AutoreplySection,
  ReadingPaneSection,
  SignatureSection,
  SpamFilterSection,
} from "@/components/mail/MailSettingsSection";
import { MasterPasswordSection } from "@/components/security/MasterPasswordSection";
import { TwoFactorSection } from "@/components/security/TwoFactorSection";

import { fingerprint } from "@/lib/crypto";
import { formatBytes } from "@/lib/plans";
import {
  MAIL_DOMAIN,
  HANDLE_RE,
  isValidMailHandle,
  normalizeHandleForDomain,
} from "@/components/auth/HandleField";
import {
  AtSign,
  CheckCircle2,
  ChevronDown,
  Copy,
  Inbox,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  PanelRight,
  PenLine,
  Plus,
  Reply,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/mailcripty")({
  head: () => ({
    meta: [
      { title: "Dashboard account — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Gestisci il tuo account MailCripty: indirizzo principale, alias in base al piano, spazio usato.",
      },
      { property: "og:title", content: "Dashboard account — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Indirizzo principale, alias, piano e spazio: tutto il tuo account MailCripty.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});

// Limite esteso (50 alias) riservato all'account amministratore admin.dev.ai@mailcripty.com.
// Per gli altri account il limite dipende dal piano: FREE 0, PRO 4, TOP 10.
const ADMIN_UID = "083da989-e27f-482d-872e-41ef85e0fdf3";
const ADMIN_MAX_ALIASES = 50;

type AliasRow = { id: string; address: string; created_at: string };

type ProfileRow = {
  id: string;
  email: string;
  display_name: string | null;
  mailcripty_address: string | null;
  public_key_jwk: string | null;
  created_at: string;
};

function Collapsible({
  icon: Icon,
  title,
  aside,
  open,
  onToggle,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  aside?: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="panel p-6">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-2 text-left"
        aria-expanded={open}
      >
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Icon className="size-4 text-primary" /> {title}
          {aside}
        </h2>
        <ChevronDown
          className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && <div className="mt-4">{children}</div>}
    </section>
  );
}

function DashboardPage() {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [aliases, setAliases] = useState<AliasRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [handle, setHandle] = useState("");
  const [status, setStatus] = useState<"idle" | "invalid" | "checking" | "free" | "taken">("idle");
  const [adding, setAdding] = useState(false);
  const [counts, setCounts] = useState({ total: 0, unread: 0 });
  const [orgDomains, setOrgDomains] = useState<string[]>([]);
  const [hasOrg, setHasOrg] = useState(false);
  const [aliasDomain, setAliasDomain] = useState("");
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const toggleSection = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  const planInfo = usePlan(userId);
  const openPortal = useServerFn(openCustomerPortal);

  const load = useCallback(async () => {
    const { data: userData } = await supabase.auth.getUser();
    const uid = userData.user?.id ?? null;
    setUserId(uid);
    if (!uid) return;
    const [{ data: prof }, { data: al }, { data: msgs }] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, email, display_name, mailcripty_address, public_key_jwk, created_at")
        .eq("id", uid)
        .maybeSingle(),
      supabase.from("user_aliases").select("id, address, created_at").order("created_at"),
      supabase.from("messages").select("id, recipient_id, read_at"),
    ]);
    setProfile((prof as ProfileRow | null) ?? null);
    setAliases((al as AliasRow[] | null) ?? []);
    const { data: memberships } = await supabase.from("org_members").select("org_id");
    const orgIds = [...new Set((memberships ?? []).map((m) => m.org_id))];
    setHasOrg(orgIds.length > 0);
    if (orgIds.length > 0) {
      const { data: doms } = await supabase
        .from("org_domains")
        .select("domain")
        .in("org_id", orgIds)
        .eq("status", "active");
      setOrgDomains([...new Set((doms ?? []).map((d) => d.domain))]);
    }
    const rows = msgs ?? [];
    setCounts({
      total: rows.length,
      unread: rows.filter((m) => m.recipient_id === uid && !m.read_at).length,
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!handle) {
      setStatus("idle");
      return;
    }
    const isMailDomain = (aliasDomain || MAIL_DOMAIN) === MAIL_DOMAIN;
    if (isMailDomain ? !isValidMailHandle(handle) : !HANDLE_RE.test(handle)) {
      setStatus("invalid");
      return;
    }
    setStatus("checking");
    let active = true;
    const domain = aliasDomain || MAIL_DOMAIN;
    const timer = setTimeout(async () => {
      const res = await checkHandleAvailable({ data: { handle, domain } });
      if (!active) return;
      setStatus(!res.ok ? "invalid" : res.available ? "free" : "taken");
    }, 400);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [handle, aliasDomain]);


  const addAlias = async () => {
    if (!userId || status !== "free") return;
    setAdding(true);
    const domain = aliasDomain || MAIL_DOMAIN;
    const { error } = await supabase
      .from("user_aliases")
      .insert({ user_id: userId, address: handle + domain });
    setAdding(false);
    if (error) {
      toast.error("Alias non creato", { description: error.message });
      return;
    }
    setHandle("");
    setStatus("idle");
    await syncAliasContacts(userId);
    window.dispatchEvent(new Event("mailcripty:addresses-changed"));
    toast.success("Alias creato", { description: `Ora ricevi anche su ${handle}${domain}` });
    void load();
  };

  const removeAlias = async (id: string) => {
    const { error } = await supabase.from("user_aliases").delete().eq("id", id);
    if (error) {
      toast.error("Eliminazione non riuscita", { description: error.message });
      return;
    }
    setAliases((prev) => prev.filter((a) => a.id !== id));
    toast.success("Alias eliminato");
  };

  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    toast.success("Indirizzo copiato");
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-primary" />
      </main>
    );
  }

  const primary = profile?.mailcripty_address ?? profile?.email ?? "—";
  const maxAliases =
    userId === ADMIN_UID
      ? ADMIN_MAX_ALIASES
      : planInfo.tier === "top"
        ? 10
        : planInfo.tier === "pro"
          ? 4
          : 0;
  const slotsLeft = maxAliases - aliases.length;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/70 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <Logo size={38} />
            <div>
              <p className="font-mono text-sm font-semibold tracking-[0.18em]">MAILCRIPTY</p>
              <p className="text-xs text-muted-foreground">Dashboard account</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <StorageMeter
              plan={planInfo.plan}
              usedBytes={planInfo.usedBytes}
              percent={planInfo.percent}
            />
            <Button asChild size="sm" variant="secondary">
              <Link to="/mail">
                <Inbox className="size-4" /> Cassetta Postale
              </Link>
            </Button>
            {hasOrg && (
              <Button asChild size="sm" variant="outline">
                <Link to="/dashboard">Azienda</Link>
              </Button>
            )}
            <Button variant="destructive" size="sm" onClick={() => void signOut()}>
              <LogOut className="size-4" /> Esci
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-6 py-8">
        <h1 className="text-xl font-semibold">Il tuo account</h1>

        <div className="space-y-4">
          <section className="panel p-6">
            <button
              type="button"
              onClick={() => toggleSection("indirizzo")}
              className="flex w-full items-center justify-between gap-2 text-left"
              aria-expanded={!!openSections["indirizzo"]}
            >
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Mail className="size-4 text-primary" /> Indirizzo principale
              </h2>
              <ChevronDown
                className={`size-4 text-muted-foreground transition-transform ${openSections["indirizzo"] ? "rotate-180" : ""}`}
              />
            </button>
            {openSections["indirizzo"] && (
            <>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-raised px-4 py-3">
              <span className="font-mono text-sm">{primary}</span>
              <button
                type="button"
                onClick={() => void copy(primary)}
                className="text-muted-foreground transition-colors hover:text-primary"
                aria-label="Copia indirizzo principale"
              >
                <Copy className="size-4" />
              </button>
            </div>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-border p-3">
                <dt className="text-xs text-muted-foreground">Nome visualizzato</dt>
                <dd className="mt-1 text-sm">{profile?.display_name ?? "—"}</dd>
              </div>
              <div className="rounded-lg border border-border p-3">
                <dt className="text-xs text-muted-foreground">Impronta chiave pubblica</dt>
                <dd className="mt-1 font-mono text-sm">
                  {profile?.public_key_jwk ? fingerprint(profile.public_key_jwk) : "chiavi non ancora generate"}
                </dd>
              </div>
              <div className="rounded-lg border border-border p-3">
                <dt className="text-xs text-muted-foreground">Messaggi in archivio</dt>
                <dd className="mt-1 text-sm">
                  {counts.total} · <span className="text-primary">{counts.unread} non letti</span>
                </dd>
              </div>
              <div className="rounded-lg border border-border p-3">
                <dt className="text-xs text-muted-foreground">Account attivo dal</dt>
                <dd className="mt-1 text-sm">
                  {profile?.created_at ? new Date(profile.created_at).toLocaleDateString("it-IT") : "—"}
                </dd>
              </div>
            </dl>
            </>
            )}
          </section>

          <section className="panel p-6">
            <button
              type="button"
              onClick={() => toggleSection("piano")}
              className="flex w-full items-center justify-between gap-2 text-left"
              aria-expanded={!!openSections["piano"]}
            >
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <ShieldCheck className="size-4 text-primary" /> Piano e spazio
              </h2>
              <ChevronDown
                className={`size-4 text-muted-foreground transition-transform ${openSections["piano"] ? "rotate-180" : ""}`}
              />
            </button>
            {openSections["piano"] && (
            <>
            <p className="mt-4 font-mono text-2xl">{planInfo.plan.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {formatBytes(planInfo.usedBytes)} usati su {planInfo.plan.quotaLabel}
            </p>
            <p className="mt-1 text-sm text-primary">
              {formatBytes(Math.max(planInfo.plan.quotaBytes - planInfo.usedBytes, 0))} liberi
            </p>
            <Button asChild variant="gold" className="mt-4 w-full">
              <Link to="/piani">Gestisci il piano</Link>
            </Button>
            {planInfo.tier !== "free" && (
              <Button
                variant="secondary"
                className="mt-2 w-full"
                onClick={async () => {
                  try {
                    const url = await openPortal({});
                    if (!url) {
                      toast.info("Nessun abbonamento attivo", {
                        description: "Il tuo piano non è collegato a un abbonamento a pagamento.",
                      });
                      return;
                    }
                    window.open(url, "_blank", "noopener");
                  } catch (e) {
                    toast.error("Portale non disponibile", {
                      description: e instanceof Error ? e.message : "Riprova tra poco.",
                    });
                  }
                }}
              >
                Fatture e disdetta
              </Button>
            )}
            {planInfo.expiresAt && (
              <p className="mt-2 text-center text-xs text-muted-foreground">
                Attivo fino al {new Date(planInfo.expiresAt).toLocaleDateString("it-IT")}
              </p>
            )}
            </>
            )}
          </section>

          <section className="panel p-6">
            <button
              type="button"
              onClick={() => toggleSection("fatture")}
              className="flex w-full items-center justify-between gap-2 text-left"
              aria-expanded={!!openSections["fatture"]}
            >
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <ShieldCheck className="size-4 text-primary" /> Fatture
              </h2>
              <ChevronDown
                className={`size-4 text-muted-foreground transition-transform ${openSections["fatture"] ? "rotate-180" : ""}`}
              />
            </button>
            {openSections["fatture"] && <InvoicesSection bare />}
          </section>
        </div>

        <Collapsible
          icon={PanelRight}
          title="Riquadro di lettura"
          open={!!openSections["riquadro"]}
          onToggle={() => toggleSection("riquadro")}
        >
          <ReadingPaneSection userId={userId} bare />
        </Collapsible>

        <Collapsible
          icon={PenLine}
          title="Firma personale"
          open={!!openSections["firma"]}
          onToggle={() => toggleSection("firma")}
        >
          <SignatureSection userId={userId} bare />
        </Collapsible>

        <Collapsible
          icon={Reply}
          title="Risposta automatica"
          open={!!openSections["risposta"]}
          onToggle={() => toggleSection("risposta")}
        >
          <AutoreplySection userId={userId} bare />
        </Collapsible>

        <Collapsible
          icon={ShieldAlert}
          title="Filtro antispam A.I."
          open={!!openSections["antispam"]}
          onToggle={() => toggleSection("antispam")}
        >
          <SpamFilterSection userId={userId} bare />
        </Collapsible>

        <Collapsible
          icon={KeyRound}
          title="Cambia Master Password"
          open={!!openSections["master"]}
          onToggle={() => toggleSection("master")}
        >
          <MasterPasswordSection userId={userId} bare />
        </Collapsible>

        <Collapsible
          icon={ShieldCheck}
          title="Verifica in due passaggi (2FA)"
          open={!!openSections["2fa"]}
          onToggle={() => toggleSection("2fa")}
        >
          <TwoFactorSection bare />
        </Collapsible>

        <Collapsible
          icon={KeyRound}
          title="Firma digitale"
          open={!!openSections["firmadigitale"]}
          onToggle={() => toggleSection("firmadigitale")}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Carica la chiave privata cifrata, scarica il backup e gestisci le firme salvate.
            </p>
            <Button asChild variant="secondary">
              <Link to="/firma-digitale">Apri gestione firma</Link>
            </Button>
          </div>
        </Collapsible>


        <Collapsible
          icon={AtSign}
          title="Alias @mailcripty.com"
          aside={
            <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">
              {aliases.length}/{maxAliases} alias · {1 + aliases.length}/{1 + maxAliases}{" "}
              indirizzi totali
            </span>
          }
          open={!!openSections["alias"]}
          onToggle={() => toggleSection("alias")}
        >
          <p className="text-sm text-muted-foreground">
            Ogni account può avere fino a 4 alias (piano PRO) e 10 alias (piano TOP) sullo stesso
            dominio: la posta indirizzata a un alias arriva nella stessa cassaforte, cifrata con le
            tue chiavi.
          </p>

          <ul className="mt-4 space-y-2">
            {aliases.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3"
              >
                <span className="font-mono text-sm">{a.address}</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void copy(a.address)}
                    className="text-muted-foreground transition-colors hover:text-primary"
                    aria-label={`Copia ${a.address}`}
                  >
                    <Copy className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeAlias(a.id)}
                    className="text-muted-foreground transition-colors hover:text-destructive"
                    aria-label={`Elimina ${a.address}`}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </li>
            ))}
            {aliases.length === 0 && (
              <li className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Nessun alias creato. Puoi aggiungerne fino a {maxAliases}.
              </li>
            )}
          </ul>

          {slotsLeft > 0 ? (
            <div className="mt-5 space-y-2">
              <Label htmlFor="alias">Nuovo alias</Label>
              <div className="flex flex-wrap items-stretch gap-3">
                <div className="flex min-w-[260px] flex-1 items-stretch rounded-md border border-border bg-surface focus-within:ring-1 focus-within:ring-ring">
                  <Input
                    id="alias"
                    value={handle}
                    onChange={(e) =>
                      setHandle(
                        normalizeHandleForDomain(e.target.value, aliasDomain || MAIL_DOMAIN),
                      )
                    }
                    placeholder="nome.alias"
                    autoComplete="off"
                    spellCheck={false}
                    className="border-0 bg-transparent focus-visible:ring-0"
                  />
                  <span className="flex select-none items-center gap-2 border-l border-border px-3 font-mono text-sm text-muted-foreground">
                    {orgDomains.length > 0 ? (
                      <select
                        aria-label="Dominio dell'alias"
                        className="bg-transparent font-mono text-sm"
                        value={aliasDomain || MAIL_DOMAIN}
                        onChange={(e) => setAliasDomain(e.target.value)}
                      >
                        <option value={MAIL_DOMAIN}>{MAIL_DOMAIN}</option>
                        {orgDomains.map((d) => (
                          <option key={d} value={`@${d}`}>
                            @{d}
                          </option>
                        ))}
                      </select>
                    ) : (
                      MAIL_DOMAIN
                    )}
                    {status === "checking" && <Loader2 className="size-4 animate-spin" />}
                    {status === "free" && <CheckCircle2 className="size-4 text-success" />}
                    {(status === "taken" || status === "invalid") && (
                      <XCircle className="size-4 text-destructive" />
                    )}
                  </span>
                </div>
                <Button disabled={status !== "free" || adding} onClick={() => void addAlias()}>
                  {adding ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                  Aggiungi alias
                </Button>
              </div>
              <p
                className={
                  "text-xs " +
                  (status === "free"
                    ? "text-success"
                    : status === "taken" || status === "invalid"
                      ? "text-destructive"
                      : "text-muted-foreground")
                }
              >
                {status === "free"
                  ? `${handle}${aliasDomain || MAIL_DOMAIN} è disponibile`
                  : status === "taken"
                    ? "Indirizzo già in uso"
                    : "Da 4 a 20 caratteri: lettere minuscole, numeri, punto, trattino."}
              </p>
            </div>
          ) : (
            <p className="mt-5 rounded-lg border border-border bg-surface-raised p-4 text-sm text-muted-foreground">
              {maxAliases === 0
                ? "Gli alias sono disponibili dal piano PRO (4 alias) e dal piano TOP (10 alias)."
                : `Hai raggiunto il massimo di ${maxAliases} alias del tuo piano. Elimina un alias per liberare uno slot.`}
            </p>
          )}
        </Collapsible>
      </main>
      <SiteFooter />
    </div>
  );
}
