import { useIsManager } from "@/hooks/use-is-manager";
import { usePlan } from "@/hooks/usePlan";
import { PLAN_LIMITS } from "@/lib/plan-limits";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { checkCompanyHandleAvailable, checkHandleAvailable } from "@/lib/directory.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { useContacts } from "@/hooks/useContacts";
import { MAIL_DOMAIN, isValidMailHandle, normalizeHandle } from "@/components/auth/HandleField";
import { MAIL_DOMAINS, isMailCriptyAddress } from "@/lib/site-edition";
import { useSiteEdition } from "@/lib/site-edition-context";
import {
  AtSign,
  Building2,
  Cake,
  CheckCircle2,
  Copy,
  MapPin,
  Pencil,
  Phone,
  Save,
  StickyNote,
  Tag,
  User,
  Inbox,
  Loader2,
  Mail,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";

// Gli alias seguono il piano; admin e manager mantengono il limite dedicato.
const ADMIN_UID = "083da989-e27f-482d-872e-41ef85e0fdf3";
const ADMIN_MAX_ALIASES = 100;

const PREFIXES = [
  { c: "+39", flag: "🇮🇹" }, { c: "+41", flag: "🇨🇭" }, { c: "+33", flag: "🇫🇷" },
  { c: "+49", flag: "🇩🇪" }, { c: "+34", flag: "🇪🇸" }, { c: "+44", flag: "🇬🇧" },
  { c: "+1", flag: "🇺🇸" }, { c: "+351", flag: "🇵🇹" }, { c: "+31", flag: "🇳🇱" },
  { c: "+43", flag: "🇦🇹" }, { c: "+32", flag: "🇧🇪" }, { c: "+48", flag: "🇵🇱" },
];
const MONTHS = ["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno","Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"];
const EMPTY_FORM = { last_name: "", company: "", job_title: "", website: "", encrypted_email: "", phone_prefix: "+39", phone: "", street: "", city: "", postal_code: "", country: "", bd: "", bm: "", by: "", labels: "" };

type AliasStatus = "idle" | "invalid" | "checking" | "free" | "taken";

function ContactEmailRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Copia non riuscita", { description: "Seleziona l'indirizzo e copialo manualmente." });
    }
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
      <div className="min-w-0">
        <span className="block text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
        <span className="block break-all font-mono text-xs text-muted-foreground">{value}</span>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-7 shrink-0 gap-1 px-2 text-[10px]"
        onClick={() => void copy()}
        aria-label={copied ? `Copiato: ${label}` : `Copia ${label}: ${value}`}
      >
        {copied ? <CheckCircle2 className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
        {copied ? "Copiato" : "Copia"}
      </Button>
    </div>
  );
}

export const Route = createFileRoute("/_authenticated/rubrica")({
  head: () => ({
    meta: [
      { title: "Rubrica — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Gestisci i tuoi contatti MailCripty ed esterni: nomi, indirizzi, preferiti e note.",
      },
      { property: "og:title", content: "Rubrica — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Contatti cifrati e indirizzi esterni sempre a portata di mano.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContactsPage,
});

function ContactsPage() {
  const { mailDomain } = useSiteEdition();
  const [userId, setUserId] = useState<string | null>(null);
  const isManager = useIsManager(userId);
  const planInfo = usePlan(userId);
  const { contacts, loading, refresh, add, update, remove, loadDetails } = useContacts(userId);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);
  const editorRef = useRef<HTMLElement>(null);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [f, setF] = useState(EMPTY_FORM);
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [aliasOpen, setAliasOpen] = useState(false);
  const [aliasHandle, setAliasHandle] = useState("");
  const [aliasDomain, setAliasDomain] = useState<string>(mailDomain);
  const [aliasStatus, setAliasStatus] = useState<AliasStatus>("idle");
  const [addingAlias, setAddingAlias] = useState(false);
  const [aliasCount, setAliasCount] = useState(0);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
  }, []);

  useEffect(() => {
    if (!userId) return;
    void supabase
      .from("user_aliases")
      .select("id", { count: "exact", head: true })
      .then(({ count }) => setAliasCount(count ?? 0));
  }, [userId]);

  useEffect(() => {
    if (!aliasOpen || !aliasHandle) {
      setAliasStatus("idle");
      return;
    }
    if (!isValidMailHandle(aliasHandle)) {
      setAliasStatus("invalid");
      return;
    }
    setAliasStatus("checking");
    let active = true;
    const timer = setTimeout(async () => {
      const res = MAIL_DOMAINS.some((d) => d === aliasDomain)
        ? await checkHandleAvailable({ data: { handle: aliasHandle, domain: aliasDomain } })
        : await checkCompanyHandleAvailable({ data: { handle: aliasHandle, domain: aliasDomain } });
      if (!active) return;
      setAliasStatus(!res.ok ? "invalid" : res.available ? "free" : "taken");
    }, 400);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [aliasOpen, aliasHandle, aliasDomain]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) => c.display_name.toLowerCase().includes(q) || c.address.toLowerCase().includes(q),
    );
  }, [contacts, query]);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setAddress("");
    setNotes("");
    setF(EMPTY_FORM);
  };

  const handleEdit = async (id: string) => {
    setLoadingEditId(id);
    try {
      const { data: contact, error } = await loadDetails(id);
      if (error || !contact) {
        toast.error("Contatto non caricato", { description: error ?? "Contatto non disponibile" });
        return;
      }
      setName(contact.first_name ?? contact.display_name);
      setAddress(contact.address);
      setNotes(contact.notes ?? "");
      setF({
        last_name: contact.last_name ?? "", company: contact.company ?? "", job_title: contact.job_title ?? "", website: contact.website ?? "", encrypted_email: contact.encrypted_email ?? "",
        phone_prefix: contact.phone_prefix ?? "+39", phone: contact.phone ?? "", street: contact.street ?? "",
        city: contact.city ?? "", postal_code: contact.postal_code ?? "", country: contact.country ?? "",
        bd: contact.birthday_day?.toString() ?? "", bm: contact.birthday_month?.toString() ?? "",
        by: contact.birthday_year?.toString() ?? "", labels: contact.labels.join(", "),
      });
      setEditingId(id);
      setExpanded(true);
      setAliasOpen(false);
      editorRef.current?.scrollIntoView({ block: "start" });
      editorRef.current?.querySelector<HTMLInputElement>('input[aria-label="Nome"]')?.focus({ preventScroll: true });
    } catch {
      toast.error("Contatto non caricato. Riprova.");
    } finally {
      setLoadingEditId(null);
    }
  };

  const handleSave = async () => {
    if (name.trim().length < 2 || !address.includes("@")) {
      toast.error("Inserisci nome e indirizzo email validi");
      return;
    }
    setSaving(true);
    const t = (v: string) => v.trim() || null;
    const n = (v: string) => (v ? Number(v) : null);
    const day = n(f.bd);
    if (day !== null && (day < 1 || day > 31)) {
      toast.error("Giorno del compleanno non valido");
      setSaving(false);
      return;
    }
    const displayName = [name.trim(), f.last_name.trim()].filter(Boolean).join(" ");
    const input = {
      display_name: displayName,
      address: address.trim().toLowerCase(),
      notes: t(notes),
      extra: {
        first_name: t(name), last_name: t(f.last_name), company: t(f.company), job_title: t(f.job_title), website: t(f.website), encrypted_email: t(f.encrypted_email)?.toLowerCase() ?? null,
        phone_prefix: f.phone ? f.phone_prefix : null, phone: t(f.phone), street: t(f.street), city: t(f.city),
        postal_code: t(f.postal_code), country: t(f.country), birthday_day: day, birthday_month: n(f.bm),
        birthday_year: n(f.by), labels: f.labels.split(",").map((x) => x.trim()).filter(Boolean),
      },
    };
    try {
      const { error } = editingId
        ? await update(editingId, { display_name: input.display_name, address: input.address, notes: input.notes, ...input.extra })
        : await add(input);
      if (error) {
        toast.error("Contatto non salvato", { description: error });
        return;
      }
      toast.success(editingId ? "Contatto aggiornato" : "Contatto aggiunto");
      resetForm();
    } catch {
      toast.error("Contatto non salvato. Riprova.");
    } finally {
      setSaving(false);
    }
  };

  const maxAliases = userId === ADMIN_UID || isManager ? ADMIN_MAX_ALIASES : PLAN_LIMITS[planInfo.tier].aliases;
  const aliasSlotsLeft = maxAliases - aliasCount;

  const addAliasHere = async () => {
    if (!userId || aliasStatus !== "free") return;
    setAddingAlias(true);
    const { error } = await supabase
      .from("user_aliases")
      .insert({ user_id: userId, address: aliasHandle + aliasDomain });
    setAddingAlias(false);
    if (error) {
      toast.error("Alias non creato", { description: error.message });
      return;
    }
    setAliasHandle("");
    setAliasStatus("idle");
    setAliasCount((c) => c + 1);
    await refresh();
    window.dispatchEvent(new Event("mailcripty:addresses-changed"));
    toast.success("Alias creato", { description: `Ora ricevi anche su ${aliasHandle}${aliasDomain}` });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/70 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <Logo size={38} />
            <div>
              <p className="font-mono text-sm font-semibold tracking-[0.18em]">RUBRICA</p>
              <p className="text-xs text-muted-foreground">Contatti MailCripty ed esterni</p>
            </div>
          </div>
          <Button asChild variant="secondary" size="sm">
            <Link to="/mailcripty">
              <Inbox className="size-4" /> Torna alla posta
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 grid-cols-1 gap-6 px-6 py-8 lg:grid-cols-[340px_1fr]">
        <section ref={editorRef} className="panel h-fit min-w-0 scroll-mt-4 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold">
              {editingId ? <Pencil className="size-3.5 text-primary" /> : <UserPlus className="size-3.5 text-primary" />}
              {editingId ? "Modifica contatto" : "Nuovo contatto"}
            </h2>
            <Button
              variant="secondary"
              size="sm"
              className="h-6 gap-1 px-2 text-[11px]"
              disabled={saving || loadingEditId !== null || editingId !== null}
              onClick={() => {
                if (aliasSlotsLeft <= 0) {
                  toast.error(`Hai raggiunto il massimo di ${maxAliases} alias`);
                  return;
                }
                setAliasOpen((v) => !v);
              }}
            >
              <AtSign className="size-3" /> Aggiungi Alias
            </Button>
          </div>
          <fieldset disabled={saving || loadingEditId !== null} className="mt-1.5 min-w-0 space-y-1.5">
            <div className="flex items-center gap-1.5">
              <User className="size-3.5 shrink-0 text-muted-foreground" />
              <Input aria-label="Nome" className="h-7 text-xs" placeholder="Nome" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="flex items-center gap-1.5 pl-5">
              <Input aria-label="Cognome" className="h-7 text-xs" placeholder="Cognome" value={f.last_name} onChange={(e) => setF({ ...f, last_name: e.target.value })} />
            </div>
            <div className="flex items-center gap-1.5">
              <Mail className="size-3.5 shrink-0 text-muted-foreground" />
              <Input aria-label="Email" type="email" className="h-7 text-xs" placeholder="nome@mailcripty.com" value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            <div className="flex items-center gap-1.5">
              <Phone className="size-3.5 shrink-0 text-muted-foreground" />
              <select aria-label="Prefisso" className="h-7 rounded-md border border-input bg-surface px-1 text-xs" value={f.phone_prefix} onChange={(e) => setF({ ...f, phone_prefix: e.target.value })}>
                {PREFIXES.map((p) => <option key={p.c} value={p.c}>{p.flag} {p.c}</option>)}
              </select>
              <Input aria-label="Telefono" type="tel" className="h-7 text-xs" placeholder="Telefono" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
            </div>
            <div className="pl-5">
              <Input aria-label="Email criptata" type="email" className="h-7 text-xs" placeholder="Email criptata (es. nome@mailcripty.com)" value={f.encrypted_email} onChange={(e) => setF({ ...f, encrypted_email: e.target.value })} />
            </div>
            <div className="pl-5">
              <Input aria-label="Web" type="text" inputMode="url" className="h-7 text-xs" placeholder="Web (www.esempio.com)" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
            </div>
            {expanded && (
              <>
                <div className="flex items-center gap-1.5">
                  <Building2 className="size-3.5 shrink-0 text-muted-foreground" />
                  <Input aria-label="Società" className="h-7 text-xs" placeholder="Società" value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} />
                </div>
                <div className="pl-5">
                  <Input aria-label="Qualifica" className="h-7 text-xs" placeholder="Qualifica" value={f.job_title} onChange={(e) => setF({ ...f, job_title: e.target.value })} />
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
                  <Input aria-label="Indirizzo" className="h-7 text-xs" placeholder="Via e numero" value={f.street} onChange={(e) => setF({ ...f, street: e.target.value })} />
                </div>
                <div className="grid grid-cols-[1fr_70px] gap-1.5 pl-5">
                  <Input aria-label="Città" className="h-7 text-xs" placeholder="Città" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} />
                  <Input aria-label="CAP" className="h-7 text-xs" placeholder="CAP" value={f.postal_code} onChange={(e) => setF({ ...f, postal_code: e.target.value })} />
                </div>
                <div className="pl-5">
                  <Input aria-label="Nazione" className="h-7 text-xs" placeholder="Nazione" value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} />
                </div>
                <div className="flex items-center gap-1.5">
                  <Cake className="size-3.5 shrink-0 text-muted-foreground" />
                  <Input aria-label="Giorno" inputMode="numeric" className="h-7 w-14 text-xs" placeholder="Giorno" value={f.bd} onChange={(e) => setF({ ...f, bd: e.target.value.replace(/\D/g, "").slice(0, 2) })} />
                  <select aria-label="Mese" className="h-7 min-w-0 flex-1 rounded-md border border-input bg-surface px-1 text-xs" value={f.bm} onChange={(e) => setF({ ...f, bm: e.target.value })}>
                    <option value="">Mese</option>
                    {MONTHS.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}
                  </select>
                  <Input aria-label="Anno (facoltativo)" inputMode="numeric" className="h-7 w-16 text-xs" placeholder="Anno" value={f.by} onChange={(e) => setF({ ...f, by: e.target.value.replace(/\D/g, "").slice(0, 4) })} />
                </div>
                <div className="flex items-center gap-1.5">
                  <Tag className="size-3.5 shrink-0 text-muted-foreground" />
                  <Input aria-label="Etichette" className="h-7 text-xs" placeholder="Etichette (es. Lavoro, Clienti)" value={f.labels} onChange={(e) => setF({ ...f, labels: e.target.value })} />
                </div>
              </>
            )}
            <div className="flex items-start gap-1.5">
              <StickyNote className="mt-1.5 size-3.5 shrink-0 text-muted-foreground" />
              <textarea aria-label="Note" rows={2} className="w-full rounded-md border border-input bg-surface px-2 py-1 text-xs" placeholder="Note" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <Button variant="link" size="sm" type="button" className="h-auto whitespace-normal px-0 text-left text-[11px] font-semibold" onClick={() => setExpanded((v) => !v)}>
              {expanded ? "Riduci" : "Espandi (società, indirizzo, compleanno, etichette)"}
            </Button>
            <Button size="sm" className="h-7 w-full text-xs" disabled={saving} onClick={() => void handleSave()}>
              {saving ? <Loader2 className="size-3.5 animate-spin" /> : editingId ? <Save className="size-3.5" /> : <UserPlus className="size-3.5" />}
              {editingId ? "Salva modifiche" : "Aggiungi"}
            </Button>
            {editingId && <Button variant="secondary" size="sm" className="h-7 w-full text-xs" onClick={resetForm}>Annulla</Button>}
          </fieldset>

          {aliasOpen && (
            <div className="mt-3 space-y-1.5 rounded-lg border border-border bg-surface-raised p-2.5">
              <p className="text-[11px] font-semibold">Nuovo alias</p>
              <div className="flex items-stretch rounded-md border-2 border-ring bg-surface focus-within:ring-1 focus-within:ring-ring">
                <Input
                  aria-label="Nome dell'alias"
                  value={aliasHandle}
                  onChange={(e) => setAliasHandle(normalizeHandle(e.target.value))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && aliasStatus === "free") void addAliasHere();
                  }}
                  placeholder="nome.alias"
                  autoComplete="off"
                  spellCheck={false}
                  className="h-7 border-0 bg-transparent text-xs focus-visible:ring-0"
                />
                <span className="flex select-none items-center gap-1.5 border-l border-border px-2 font-mono text-xs text-muted-foreground">
                  <select aria-label="Dominio dell'alias" className="bg-transparent" value={aliasDomain} onChange={(e) => setAliasDomain(e.target.value)}>
                    {MAIL_DOMAINS.map((d) => <option key={d} value={d} className="bg-popover text-popover-foreground">{d}</option>)}
                  </select>
                  {aliasStatus === "checking" && <Loader2 className="size-3 animate-spin" />}
                  {aliasStatus === "free" && <CheckCircle2 className="size-3 text-success" />}
                  {(aliasStatus === "taken" || aliasStatus === "invalid") && (
                    <XCircle className="size-3 text-destructive" />
                  )}
                </span>
              </div>
              <p
                className={
                  "text-[11px] " +
                  (aliasStatus === "free"
                    ? "text-success"
                    : aliasStatus === "taken" || aliasStatus === "invalid"
                      ? "text-destructive"
                      : "text-muted-foreground")
                }
              >
                {aliasStatus === "free"
                  ? `${aliasHandle}${aliasDomain} è disponibile`
                  : aliasStatus === "taken"
                    ? "Indirizzo già in uso"
                    : "Lettere minuscole, numeri e punto (non all'inizio, alla fine o doppi)."}
              </p>
              <Button
                size="sm"
                className="h-7 w-full text-xs"
                disabled={aliasStatus !== "free" || addingAlias}
                onClick={() => void addAliasHere()}
              >
                {addingAlias ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
                Crea alias
              </Button>
            </div>
          )}
        </section>

        <section className="panel min-w-0 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Users className="size-4 text-primary" /> Contatti ({contacts.length})
            </h2>
            <Input
              className="max-w-56"
              placeholder="Cerca…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="mt-5 space-y-3">
            {loading && <Loader2 className="size-5 animate-spin text-primary" />}
            {!loading && filtered.length === 0 && (
              <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                Nessun contatto in rubrica.
              </p>
            )}
            {filtered.map((c) => {
              const encrypted = isMailCriptyAddress(c.address) || (c.encrypted_email ? isMailCriptyAddress(c.encrypted_email) : false);
              return (
                <article
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4"
                >
                  <div className="min-w-0 max-w-full flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      <span className="break-words [overflow-wrap:anywhere]">{c.display_name}</span>
                      {encrypted ? (
                        <span className="flex items-center gap-1 rounded-md border border-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                          <ShieldCheck className="size-3" /> Cifrabile
                        </span>
                      ) : (
                        <span className="rounded-md border border-border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                          Esterno
                        </span>
                      )}
                    </p>
                    <div className="mt-1 space-y-1.5">
                      <ContactEmailRow label="Email" value={c.address} />
                      {c.encrypted_email && <ContactEmailRow label="Email criptata" value={c.encrypted_email} />}
                    </div>
                    {c.notes && <p className="mt-1 break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">{c.notes}</p>}
                  </div>
                  <div className="flex max-w-full flex-wrap items-center gap-2">
                    <button
                      aria-label="Preferito"
                      onClick={() => void update(c.id, { is_favorite: !c.is_favorite })}
                      className={c.is_favorite ? "text-gold" : "text-muted-foreground"}
                    >
                      <Star className={`size-4 ${c.is_favorite ? "fill-current" : ""}`} />
                    </button>
                    <Button asChild variant="secondary" size="sm">
                      <Link to="/mailcripty" search={{ to: c.address }}>
                        <Mail className="size-4" /> Scrivi
                      </Link>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={saving || loadingEditId !== null}
                      onClick={() => void handleEdit(c.id)}
                    >
                      {loadingEditId === c.id ? <Loader2 className="size-4 animate-spin" /> : <Pencil className="size-4" />}
                      Modifica
                    </Button>
                    <button
                      aria-label="Elimina contatto"
                      onClick={() => void remove(c.id)}
                      className="text-muted-foreground transition-colors hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
