import { MailImportArchive } from "@/components/mail-import/MailImportArchive";
import { useIsManager } from "@/hooks/use-is-manager";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { checkCompanyHandleAvailable, checkHandleAvailable } from "@/lib/directory.functions";
import { syncAliasContacts } from "@/lib/aliasContacts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { StorageMeter } from "@/components/plans/StorageMeter";
import { usePlan } from "@/hooks/usePlan";
import { PLAN_LIMITS } from "@/lib/plan-limits";
import { useServerFn } from "@tanstack/react-start";
import { openCustomerPortal } from "@/utils/payments.functions";
import { BillingDetailsDialog } from "@/components/billing/BillingDetailsDialog";
import { InvoicesSection } from "@/components/billing/InvoicesSection";
import { MouseTipsSettingsSection, ThemeSettingsSection } from "@/components/settings/SettingsDialog";
import { DataRegionSettingsSection } from "@/components/settings/DataRegionSection";
import { ServiceStatusLight } from "@/components/settings/ServiceStatusLight";
import { FontSettingsSection } from "@/components/layout/FontPicker";
import { LanguagePicker } from "@/components/layout/LanguagePicker";
import { EditionSettingsSection } from "@/components/settings/EditionChooser";
import { CookieSettingsButton } from "@/components/privacy/CookieConsent";
import { ExportMailboxButton, type ExportableMessage } from "@/components/mail/ExportMailboxButton";
import { ImportMailboxButton } from "@/components/mail/ImportMailboxButton";
import {
  AutoreplySection,
  ReadingPaneSection,
  TrashRetentionSection,
  SignatureSection,
  SpamFilterSection,
} from "@/components/mail/MailSettingsSection";
import { MailRulesSection } from "@/components/mail/MailRulesSection";
import { MailFormatSettings } from "@/components/mail/MailFormatSettings";
import { MasterPasswordSection } from "@/components/security/MasterPasswordSection";
import { TwoFactorSection } from "@/components/security/TwoFactorSection";
import { useI18n } from "@/lib/i18n";
import { MAIL_DOMAINS, twinMailAddresses } from "@/lib/site-edition";
import { useSiteEdition } from "@/lib/site-edition-context";

import { decryptMessage, decryptPrivateKey, messageEnvelope, type EncryptedBlob } from "@/lib/crypto";
import { withSharedKeys } from "@/lib/shared-alias-keys";
import { useKeyFingerprint } from "@/hooks/useKeyFingerprint";
import { readVaultSession } from "@/lib/vaultSession";
import { proveVaultUnlock, revokeVaultUnlock } from "@/lib/vault-proof";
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
  Download,
  Inbox,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Globe,
  MousePointer2, MapPin,
  Palette,
  PanelRight,
  PenLine,
  Plus,
  Reply,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Type,
  Upload,
  XCircle,
  ListFilter,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Impostazioni account — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Gestisci le impostazioni MailCripty: account, alias, sicurezza, lingua, carattere e temi.",
      },
      { property: "og:title", content: "Impostazioni account — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Impostazioni di account, posta e interfaccia MailCripty in una sola pagina.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});

// Limite esteso (100 alias) riservato all'account amministratore admin.dev.ai@mailcripty.com.
// Per gli altri account il limite dipende dal piano: FREE 0, PRO 4, TOP 10.
const ADMIN_UID = "083da989-e27f-482d-872e-41ef85e0fdf3";
const ADMIN_MAX_ALIASES = 100;

type AliasRow = { id: string; address: string; created_at: string };

type ProfileRow = {
  id: string;
  email: string;
  display_name: string | null;
  mailcripty_address: string | null;
  public_key_jwk: string | null;
  encrypted_private_key: EncryptedBlob | null;
  created_at: string;
};

type DashboardMessage = ExportableMessage & {
  sender_id: string;
  recipient_id: string;
  iv: string | null;
  ciphertext: string | null;
  encrypted_aes_key: string | null;
  sender_iv: string | null;
  sender_ciphertext: string | null;
  sender_encrypted_aes_key: string | null;
  key_id: string | null;
  sender_key_id: string | null;
};

// Only the columns the .eml exporter needs; never pull the whole row on page load.
const EXPORT_COLUMNS =
  "id, sender_email, recipient_email, sender_id, recipient_id, is_encrypted, plain_subject, plain_body, created_at, iv, ciphertext, encrypted_aes_key, sender_iv, sender_ciphertext, sender_encrypted_aes_key, key_id, sender_key_id";


type SectionDef = {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  labelKey: string;
  aside?: React.ReactNode;
  body: React.ReactNode;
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
    <section className="panel px-3 py-1.5">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-2 text-left"
        aria-expanded={open}
      >
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon className="size-3.5 text-primary" /> {title}
          {aside}
        </h2>
        <ChevronDown
          className={`size-3.5 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && <div className="mt-2">{children}</div>}
    </section>
  );
}

function DashboardPage() {
  const { lang, t } = useI18n();
  const { mailDomain } = useSiteEdition();
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);
  const isManager = useIsManager(userId);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const keyFingerprint = useKeyFingerprint(profile?.public_key_jwk);
  const [aliases, setAliases] = useState<AliasRow[]>([]);
  const [messages, setMessages] = useState<DashboardMessage[]>([]);
  const [exportLoading, setExportLoading] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);
  const exportRowsLoaded = useRef(false);
  const [exportKey, setExportKey] = useState<CryptoKey | null>(null);
  const [loading, setLoading] = useState(true);
  const [handle, setHandle] = useState("");
  const [status, setStatus] = useState<"idle" | "invalid" | "checking" | "free" | "taken">("idle");
  const [adding, setAdding] = useState(false);
  const [counts, setCounts] = useState({ total: 0, unread: 0 });
  const [orgDomains, setOrgDomains] = useState<string[]>([]);
  const [hasOrg, setHasOrg] = useState(false);
  const [aliasDomain, setAliasDomain] = useState<string>(mailDomain);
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
    const [{ data: prof }, { data: al }, { data: mail }, { data: adminRole, error: roleError }] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, email, display_name, mailcripty_address, public_key_jwk, encrypted_private_key, created_at")
        .eq("id", uid)
        .maybeSingle(),
      supabase.from("user_aliases").select("id, address, created_at").order("created_at"),
      // Counters only: bodies and envelopes are fetched lazily when exporting.
      supabase.rpc("my_mail_counts"),
      supabase.from("user_roles").select("role").eq("user_id", uid).eq("role", "admin").maybeSingle(),
    ]);
    setIsAdmin(!roleError && adminRole?.role === "admin");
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
      // Gli alias aziendali li assegna un amministratore di MailCripty.
      if (adminRole?.role === "admin") setOrgDomains([...new Set((doms ?? []).map((d) => d.domain))]);
    }
    setCounts({ total: Number(mail?.[0]?.total ?? 0), unread: Number(mail?.[0]?.unread_all ?? 0) });
    setLoading(false);
  }, []);

  const ensureExportRows = useCallback(async () => {
    if (exportRowsLoaded.current) return;
    setExportLoading(true);
    setExportFailed(false);
    try {
      const { data, error } = await supabase.from("messages").select(EXPORT_COLUMNS);
      if (error) {
        setExportFailed(true);
        toast.error("Impossibile caricare i messaggi", { description: error.message });
        return;
      }
      exportRowsLoaded.current = true;
      setMessages((data as DashboardMessage[] | null) ?? []);
    } finally {
      setExportLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    // I testi si caricano solo dopo lo sblocco, mai all'apertura della sezione.
    if (openSections["esporta"] && exportKey) void ensureExportRows();
  }, [openSections["esporta"], exportKey, ensureExportRows]);

  useEffect(() => {
    if (!userId || !profile?.encrypted_private_key) return;
    const session = readVaultSession(userId);
    if (!session) return;
    let active = true;
    void decryptPrivateKey(profile.encrypted_private_key, session.secret)
      .then(async (key) => {
        await proveVaultUnlock(key);
        if (active) setExportKey(key);
      })
      .catch(() => setExportKey(null));
    return () => {
      active = false;
    };
  }, [userId, profile]);

  const decryptExportRow = useCallback(
    async (row: DashboardMessage) => {
      if (!exportKey) return null;
      const sentExternally = row.sender_id === userId && row.recipient_id !== userId;
      const envelope = sentExternally
        ? row.sender_iv && row.sender_ciphertext && row.sender_encrypted_aes_key
          ? messageEnvelope(row.sender_iv, row.sender_ciphertext, row.sender_encrypted_aes_key, row.sender_key_id)
          : null
        : row.iv && row.ciphertext && row.encrypted_aes_key
          ? messageEnvelope(row.iv, row.ciphertext, row.encrypted_aes_key, row.key_id)
          : null;
      if (!envelope) return null;
      try {
        return JSON.parse(await withSharedKeys(exportKey, () => decryptMessage(envelope, exportKey))) as { subject: string; body: string };
      } catch {
        return null;
      }
    },
    [exportKey, userId],
  );

  useEffect(() => {
    if (!handle) {
      setStatus("idle");
      return;
    }
    const isMailDomain = MAIL_DOMAINS.some((d) => d === (aliasDomain || MAIL_DOMAIN));
    if (isMailDomain ? !isValidMailHandle(handle) : !HANDLE_RE.test(handle)) {
      setStatus("invalid");
      return;
    }
    setStatus("checking");
    let active = true;
    const domain = aliasDomain || MAIL_DOMAIN;
    const timer = setTimeout(async () => {
      const res = MAIL_DOMAINS.some((d) => d === domain)
        ? await checkHandleAvailable({ data: { handle: handle, domain: domain } })
        : await checkCompanyHandleAvailable({ data: { handle: handle, domain: domain } });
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
    await revokeVaultUnlock();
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
    userId === ADMIN_UID || isManager
      ? ADMIN_MAX_ALIASES
      : PLAN_LIMITS[planInfo.tier].aliases;
  const slotsLeft = maxAliases - aliases.length;

  const collator = new Intl.Collator(lang, { sensitivity: "base", numeric: true });
  const sections: SectionDef[] = [
    {
      id: "font",
      icon: Type,
      labelKey: "dash.font",
      body: <FontSettingsSection />,
    },
    {
      id: "lingua",
      icon: Globe,
      labelKey: "dash.language",
      body: <LanguagePicker />,
    },
    {
      id: "edizione",
      icon: Globe,
      labelKey: "dash.edition",
      body: <div className="space-y-3"><EditionSettingsSection /><CookieSettingsButton /></div>,
    },
    {
      id: "mouseTips",
      icon: MousePointer2,
      labelKey: "dash.mouseTips",
      body: <MouseTipsSettingsSection />,
    },
    {
      id: "dataRegion",
      icon: MapPin,
      labelKey: "dash.dataRegion",
      body: <DataRegionSettingsSection userId={userId} />,
    },
    {
      id: "temi",
      icon: Palette,
      labelKey: "dash.themes",
      body: <ThemeSettingsSection />,
    },
    {
      id: "alias",
      icon: AtSign,
      labelKey: "dash.alias",
      aside: (
        <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">
          {t("dash.aliasCount", {
            used: String(aliases.length),
            max: String(maxAliases),
            total: String(1 + aliases.length),
            totalMax: String(1 + maxAliases),
          })}
        </span>
      ),
      body: (
        <>
            <p className="text-sm text-muted-foreground">
              Ogni account può avere fino a 4 alias (piano TOP) e 10 alias (piano PRO) sullo stesso
              account: la posta indirizzata a un alias arriva nella stessa cassetta postale, cifrata con le
              tue chiavi.
            </p>

            <ul className="mt-2 space-y-1">
              {aliases.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-1"
                >
                  <span className="flex min-w-0 flex-col gap-1 font-mono text-sm">
                    {twinMailAddresses(a.address).map((address) => <span key={address} className="flex items-center gap-2 break-all">
                      {address}<Button variant="ghost" size="icon" className="size-6 shrink-0" onClick={() => void copy(address)} aria-label={`Copia ${address}`}><Copy className="size-3.5" /></Button>
                    </span>)}
                  </span>
                  <div className="flex items-center gap-2">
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
                <li className="rounded-lg border border-dashed border-border p-2.5 text-center text-sm text-muted-foreground">
                  Nessun alias creato. Puoi aggiungerne fino a {maxAliases}.
                </li>
              )}
            </ul>

            {slotsLeft > 0 ? (
              <div className="mt-2 space-y-1">
                <Label htmlFor="alias" className="text-xs">
                  Nuovo alias
                </Label>
                <div className="flex flex-wrap items-stretch gap-2">
                  <div className="flex min-w-[260px] flex-1 items-stretch rounded-md border-2 border-ring bg-surface focus-within:ring-1 focus-within:ring-ring">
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
                      {MAIL_DOMAINS.length + orgDomains.length > 1 ? (
                        <select
                          aria-label="Dominio dell'alias"
                          className="bg-transparent font-mono text-sm"
                          value={aliasDomain || MAIL_DOMAIN}
                          onChange={(e) => setAliasDomain(e.target.value)}
                        >
                          {MAIL_DOMAINS.map((d) => <option key={d} value={d} className="bg-popover text-popover-foreground">{d}</option>)}
                          {orgDomains.map((d) => (
                            <option key={d} value={`@${d}`} className="bg-popover text-popover-foreground">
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
              <p className="mt-2 rounded-lg border border-border bg-surface-raised p-2.5 text-sm text-muted-foreground">
                {maxAliases === 0
                  ? "Gli alias sono disponibili dal piano TOP (4 alias) e dal piano PRO (10 alias)."
                  : `Hai raggiunto il massimo di ${maxAliases} alias del tuo piano. Elimina un alias per liberare uno slot.`}
              </p>
            )}
        </>
      ),
    },
    {
      id: "master",
      icon: KeyRound,
      labelKey: "dash.master",
      body: (
        <>
            <MasterPasswordSection userId={userId} bare />
        </>
      ),
    },
    {
      id: "fatture",
      icon: ShieldCheck,
      labelKey: "dash.invoices",
      body: (
        <>
            <h3 className="font-semibold">Dati fiscali / Partita IVA</h3>
            {userId && <BillingDetailsDialog embedded open userId={userId} onOpenChange={() => {}} onConfirmed={() => {}} />}
            <hr className="my-6 border-border" />
            <InvoicesSection bare />
        </>
      ),
    },
    {
      id: "import-ssd",
      icon: Download,
      labelKey: "dash.importMail",
      body: userId ? <MailImportArchive userId={userId} publicKey={profile?.public_key_jwk ?? null} privateKey={exportKey} /> : null,
    },
    {
      id: "esporta",
      icon: Download,
      labelKey: "dash.export",
      body: (
        <>
            <p className="mb-2 text-sm text-muted-foreground">
              Scarica la posta in formato .eml. Per decifrare i messaggi, la Cassetta Postale deve essere sbloccata.
            </p>
            {!exportKey ? null : exportFailed ? (
              <Button size="sm" variant="outline" onClick={() => void ensureExportRows()}>
                Riprova a caricare i messaggi
              </Button>
            ) : exportLoading || !exportRowsLoaded.current ? (
              <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Carico i messaggi da esportare…
              </span>
            ) : (
              <ExportMailboxButton
                messages={messages}
                decryptRow={decryptExportRow}
                keyBackup={{
                  publicKeyJwk: profile?.public_key_jwk ?? null,
                  encryptedPrivateKey: profile?.encrypted_private_key ?? null,
                }}
                disabled={!exportKey}
              />
            )}
            {!exportKey && (
              <Button asChild size="sm" variant="outline" className="ml-2">
                <Link to="/mailcripty">Sblocca la Cassetta Postale</Link>
              </Button>
            )}
        </>
      ),
    },
    {
      id: "antispam",
      icon: ShieldAlert,
      labelKey: "dash.antispam",
      body: <SpamFilterSection userId={userId} bare showLearningTools={isAdmin} />,
    },
    {
      id: "filtri",
      icon: ListFilter,
      labelKey: "dash.rules",
      body: <MailRulesSection userId={userId} />,
    },
    {
      id: "firmadigitale",
      icon: KeyRound,
      labelKey: "dash.dsign",
      body: (
        <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Carica la chiave privata cifrata, scarica il backup e gestisci le firme salvate.
              </p>
              <Button asChild variant="secondary">
                <Link to="/firma-digitale">Apri gestione firma</Link>
              </Button>
            </div>
        </>
      ),
    },
    {
      id: "firma",
      icon: PenLine,
      labelKey: "dash.signature",
      body: (
        <>
            <SignatureSection userId={userId} bare />
        </>
      ),
    },
    {
      id: "indirizzo",
      icon: Mail,
      labelKey: "dash.address",
      body: (
        <>
            <div className="space-y-1">
              {twinMailAddresses(primary).map((address) => <div key={address} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-raised px-3 py-1">
                <span className="min-w-0 break-all font-mono text-sm">{address}</span>
                <Button variant="ghost" size="icon" className="size-7 shrink-0" onClick={() => void copy(address)} aria-label={`Copia ${address}`}><Copy className="size-4" /></Button>
              </div>)}
            </div>
            <dl className="mt-2 grid gap-2 sm:grid-cols-2">
              <div className="rounded-lg border border-border p-2">
                <dt className="text-xs text-muted-foreground">Nome visualizzato</dt>
                <dd className="mt-0.5 text-sm">{profile?.display_name ?? "—"}</dd>
              </div>
              <div className="rounded-lg border border-border p-2">
                <dt className="text-xs text-muted-foreground">Impronta chiave pubblica</dt>
                <dd className="mt-0.5 font-mono text-sm">
                  {profile?.public_key_jwk ? (keyFingerprint ?? "…") : "chiavi non ancora generate"}
                </dd>
              </div>
              <div className="rounded-lg border border-border p-2">
                <dt className="text-xs text-muted-foreground">Messaggi in archivio</dt>
                <dd className="mt-0.5 text-sm">
                  {counts.total} · <span className="text-primary">{counts.unread} non letti</span>
                </dd>
              </div>
              <div className="rounded-lg border border-border p-2">
                <dt className="text-xs text-muted-foreground">Account attivo dal</dt>
                <dd className="mt-0.5 text-sm">
                  {profile?.created_at ? new Date(profile.created_at).toLocaleDateString("it-IT") : "—"}
                </dd>
              </div>
            </dl>
        </>
      ),
    },
    {
      id: "importa",
      icon: Upload,
      labelKey: "dash.import",
      body: (
        <>
            <p className="mb-2 text-sm text-muted-foreground">
              Scegli uno o più file .eml: saranno cifrati sul dispositivo e aggiunti alla Posta in arrivo.
            </p>
            <ImportMailboxButton
              userId={userId}
              email={profile?.email ?? ""}
              publicKeyJwk={profile?.public_key_jwk ?? null}
            />
        </>
      ),
    },
    {
      id: "piano",
      icon: ShieldCheck,
      labelKey: "dash.plan",
      body: (
        <>
            <p className="font-mono text-lg">{planInfo.plan.name}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {formatBytes(planInfo.usedBytes)} usati su {planInfo.plan.quotaLabel}
            </p>
            <p className="mt-0.5 text-sm text-primary">
              {formatBytes(Math.max(planInfo.plan.quotaBytes - planInfo.usedBytes, 0))} liberi
            </p>
            <Button asChild variant="gold" className="mt-2 w-full">
              <Link to="/piani">Gestisci il piano</Link>
            </Button>
            {planInfo.tier !== "free" && (
              <Button
                variant="secondary"
                className="mt-1 w-full"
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
      ),
    },
    {
      id: "riquadro",
      icon: PanelRight,
      labelKey: "dash.readingPane",
      body: (
        <>
            <ReadingPaneSection userId={userId} bare />
            <MailFormatSettings userId={userId} />
        </>
      ),
    },
    {
      id: "cestino",
      icon: Trash2,
      labelKey: "dash.trash",
      body: (
        <>
            <TrashRetentionSection userId={userId} bare />
        </>
      ),
    },
    {
      id: "risposta",
      icon: Reply,
      labelKey: "dash.autoReply",
      body: (
        <>
            <AutoreplySection userId={userId} bare />
        </>
      ),
    },
    {
      id: "2fa",
      icon: ShieldCheck,
      labelKey: "dash.twoFa",
      body: (
        <>
            <TwoFactorSection bare />
        </>
      ),
    },
  ];
  const orderedSections = [...sections].sort((a, b) =>
    collator.compare(t(a.labelKey), t(b.labelKey)),
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/70 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <Logo size={28} />
            <div className="min-w-0">
              <p className="truncate font-mono text-xs font-semibold tracking-[0.18em]">MAILCRIPTY</p>
              <p className="truncate text-[10px] text-muted-foreground">Impostazioni account</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StorageMeter
              plan={planInfo.plan}
              usedBytes={planInfo.usedBytes}
              percent={planInfo.percent}
            />
            <Button asChild size="sm" variant="secondary">
              <Link to="/mailcripty">
                <Inbox className="size-4" /> Cassetta Postale
              </Link>
            </Button>
            {hasOrg && (
              <Button asChild size="sm" variant="outline">
                <Link to="/azienda">Azienda</Link>
              </Button>
            )}
            <Button variant="destructive" size="sm" onClick={() => void signOut()}>
              <LogOut className="size-4" /> Esci
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-base font-semibold">Impostazioni</h1>
        </div>

        <ServiceStatusLight />

        {/* Le sezioni sono ordinate alfabeticamente con la lingua scelta. */}
        <div className="space-y-1.5">
          {orderedSections.map((s) => (
            <Collapsible
              key={s.id}
              icon={s.icon}
              title={t(s.labelKey)}
              aside={s.aside}
              open={!!openSections[s.id]}
              onToggle={() => toggleSection(s.id)}
            >
              {s.body}
            </Collapsible>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
