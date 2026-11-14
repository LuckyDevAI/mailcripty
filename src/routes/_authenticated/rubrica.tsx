import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { checkHandleAvailable } from "@/lib/directory.functions";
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
  CheckCircle2,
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

// Limiti alias: 4 per tutti, 50 per l'account amministratore (come nella dashboard account).
const DEFAULT_MAX_ALIASES = 4;
const ADMIN_UID = "083da989-e27f-482d-872e-41ef85e0fdf3";
const ADMIN_MAX_ALIASES = 50;

type AliasStatus = "idle" | "invalid" | "checking" | "free" | "taken";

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
  const { contacts, loading, refresh, add, update, remove } = useContacts(userId);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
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
      const res = await checkHandleAvailable({ data: { handle: aliasHandle, domain: aliasDomain } });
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

  const handleAdd = async () => {
    if (name.trim().length < 2 || !address.includes("@")) {
      toast.error("Inserisci nome e indirizzo email validi");
      return;
    }
    setSaving(true);
    const { error } = await add({ display_name: name, address, notes });
    setSaving(false);
    if (error) {
      toast.error("Contatto non salvato", { description: error });
      return;
    }
    setName("");
    setAddress("");
    setNotes("");
    toast.success("Contatto aggiunto");
  };

  const maxAliases = userId === ADMIN_UID ? ADMIN_MAX_ALIASES : DEFAULT_MAX_ALIASES;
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

      <main className="mx-auto grid w-full max-w-5xl flex-1 gap-6 px-6 py-8 lg:grid-cols-[340px_1fr]">
        <section className="panel h-fit p-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold">
              <UserPlus className="size-3.5 text-primary" /> Nuovo contatto
            </h2>
            <Button
              variant="secondary"
              size="sm"
              className="h-6 gap-1 px-2 text-[11px]"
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
          <div className="mt-1.5 space-y-1.5">
            <Label htmlFor="c-name" className="sr-only">Nome</Label>
            <Input
              id="c-name"
              className="h-7 text-xs"
              placeholder="Nome"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Label htmlFor="c-address" className="sr-only">Indirizzo</Label>
            <Input
              id="c-address"
              type="email"
              className="h-7 text-xs"
              placeholder="nome@mailcripty.com"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            <Label htmlFor="c-notes" className="sr-only">Note</Label>
            <Input
              id="c-notes"
              className="h-7 text-xs"
              placeholder="Note"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <Button size="sm" className="h-7 w-full text-xs" disabled={saving} onClick={() => void handleAdd()}>
              {saving ? <Loader2 className="size-3.5 animate-spin" /> : <UserPlus className="size-3.5" />}
              Aggiungi
            </Button>
          </div>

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

        <section className="panel p-6">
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
              const encrypted = isMailCriptyAddress(c.address);
              return (
                <article
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-semibold">
                      {c.display_name}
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
                    <p className="truncate font-mono text-xs text-muted-foreground">{c.address}</p>
                    {c.notes && <p className="mt-1 text-xs text-muted-foreground">{c.notes}</p>}
                  </div>
                  <div className="flex items-center gap-3">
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
