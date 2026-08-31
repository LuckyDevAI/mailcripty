import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { useSignatures } from "@/hooks/useSignatures";
import {
  decryptPrivateKey,
  encryptPrivateKey,
  fingerprint,
  importPrivateKey,
  type EncryptedBlob,
} from "@/lib/crypto";
import {
  ArrowLeft,
  Check,
  Download,
  KeyRound,
  Loader2,
  PenLine,
  Plus,
  Star,
  Trash2,
  Upload,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/firma-digitale")({
  head: () => ({
    meta: [
      { title: "Firma digitale — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Carica la tua chiave privata cifrata, verifica l'impronta e gestisci le firme salvate da usare nei messaggi MailCripty.",
      },
      { property: "og:title", content: "Firma digitale — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Chiave privata e firme salvate, gestite nel browser senza esporre nulla al server.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DigitalSignaturePage,
});

type ProfileRow = {
  id: string;
  public_key_jwk: string | null;
  encrypted_private_key: EncryptedBlob | null;
};

/** Costruisce la chiave pubblica JWK a partire da una chiave privata RSA JWK. */
function publicFromPrivateJwk(privateJwk: JsonWebKey): string {
  return JSON.stringify({
    kty: privateJwk.kty,
    n: privateJwk.n,
    e: privateJwk.e,
    alg: privateJwk.alg ?? "RSA-OAEP-256",
    ext: true,
    key_ops: ["encrypt"],
  });
}

function DigitalSignaturePage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [master, setMaster] = useState("");
  const [keyText, setKeyText] = useState("");
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const sig = useSignatures(userId);
  const [newName, setNewName] = useState("");
  const [newContent, setNewContent] = useState("");
  const [creating, setCreating] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editContent, setEditContent] = useState("");

  const load = useCallback(async () => {
    const { data: userData } = await supabase.auth.getUser();
    const uid = userData.user?.id ?? null;
    setUserId(uid);
    if (!uid) return;
    const { data } = await supabase
      .from("profiles")
      .select("id, public_key_jwk, encrypted_private_key")
      .eq("id", uid)
      .maybeSingle();
    setProfile((data as ProfileRow | null) ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onFile = async (file: File) => {
    const text = await file.text();
    setKeyText(text.trim());
    toast.success("File caricato", { description: file.name });
  };

  const importKey = async () => {
    if (!userId) return;
    const raw = keyText.trim();
    if (!raw) {
      toast.error("Incolla o carica la chiave privata");
      return;
    }
    if (master.length < 8) {
      toast.error("Inserisci la Master Password (almeno 8 caratteri)");
      return;
    }
    setImporting(true);
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      let blob: EncryptedBlob;
      let publicJwk: string | null = null;

      if (parsed["salt"] && parsed["iv"] && parsed["data"]) {
        // Backup già cifrato: verifica che la Master Password lo apra.
        blob = parsed as unknown as EncryptedBlob;
        const key = await decryptPrivateKey(blob, master);
        const exported = (await crypto.subtle.exportKey("jwk", key)) as JsonWebKey;
        publicJwk = publicFromPrivateJwk(exported);
      } else if (parsed["d"] && parsed["n"]) {
        // Chiave privata in chiaro: viene cifrata qui nel browser.
        const key = await importPrivateKey(raw);
        blob = await encryptPrivateKey(key, master);
        publicJwk = publicFromPrivateJwk(parsed as JsonWebKey);
      } else {
        throw new Error("Formato non riconosciuto");
      }

      if (profile?.public_key_jwk && publicJwk) {
        const current = JSON.parse(profile.public_key_jwk) as { n?: string };
        const next = JSON.parse(publicJwk) as { n?: string };
        if (current.n && next.n && current.n !== next.n) {
          throw new Error(
            "Questa chiave non corrisponde all'account: i messaggi già ricevuti resterebbero illeggibili.",
          );
        }
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          encrypted_private_key: blob as unknown as never,
          ...(profile?.public_key_jwk ? {} : { public_key_jwk: publicJwk }),
        })
        .eq("id", userId);
      if (error) throw new Error(error.message);

      setKeyText("");
      setMaster("");
      toast.success("Chiave privata caricata", {
        description: "Resta cifrata con la tua Master Password.",
      });
      void load();
    } catch (e) {
      toast.error("Caricamento non riuscito", {
        description:
          e instanceof Error ? e.message : "Chiave non valida o Master Password errata.",
      });
    } finally {
      setImporting(false);
    }
  };

  const downloadBackup = () => {
    if (!profile?.encrypted_private_key) return;
    const blob = new Blob([JSON.stringify(profile.encrypted_private_key, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mailcripty-chiave-privata-cifrata.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const addSignature = async () => {
    if (!newName.trim() || !newContent.trim()) {
      toast.error("Inserisci nome e testo della firma");
      return;
    }
    setCreating(true);
    const { error } = await sig.create(newName.trim(), newContent);
    setCreating(false);
    if (error) toast.error("Firma non salvata", { description: error });
    else {
      setNewName("");
      setNewContent("");
      toast.success("Firma salvata");
    }
  };

  const saveEdit = async () => {
    if (!editId) return;
    const { error } = await sig.update(editId, { name: editName.trim(), content: editContent });
    if (error) toast.error("Modifica non salvata", { description: error });
    else {
      setEditId(null);
      toast.success("Firma aggiornata");
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-primary" />
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/70 backdrop-blur">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <Logo size={38} />
            <div>
              <p className="font-mono text-sm font-semibold tracking-[0.18em]">MAILCRIPTY</p>
              <p className="text-xs text-muted-foreground">Firma digitale</p>
            </div>
          </div>
          <Button asChild size="sm" variant="secondary">
            <Link to="/mailcripty">
              <ArrowLeft className="size-4" /> Dashboard
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-6 py-8">
        <h1 className="text-xl font-semibold">Firma digitale</h1>

        <section className="panel p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <KeyRound className="size-4 text-primary" /> Chiave privata
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            La chiave viene cifrata nel browser con la tua Master Password prima di essere salvata:
            il server non vede mai la versione in chiaro.
          </p>

          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">Impronta chiave pubblica</dt>
              <dd className="mt-1 font-mono text-sm">
                {profile?.public_key_jwk ? fingerprint(profile.public_key_jwk) : "nessuna chiave"}
              </dd>
            </div>
            <div className="rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">Chiave privata cifrata</dt>
              <dd className="mt-1 text-sm">
                {profile?.encrypted_private_key ? "presente sul tuo account" : "non caricata"}
              </dd>
            </div>
          </dl>

          <div className="mt-5 space-y-3">
            <Label htmlFor="key">Chiave privata (JWK o backup cifrato)</Label>
            <Textarea
              id="key"
              value={keyText}
              onChange={(e) => setKeyText(e.target.value)}
              placeholder='{"kty":"RSA","n":"...","d":"..."}'
              rows={5}
              spellCheck={false}
              className="font-mono text-xs"
            />
            <input
              ref={fileRef}
              type="file"
              accept=".json,.jwk,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onFile(f);
                e.target.value = "";
              }}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="master">Master Password</Label>
                <Input
                  id="master"
                  type="password"
                  value={master}
                  onChange={(e) => setMaster(e.target.value)}
                  autoComplete="current-password"
                  placeholder="La password che protegge le chiavi"
                />
              </div>
              <div className="flex items-end gap-3">
                <Button variant="secondary" onClick={() => fileRef.current?.click()}>
                  <Upload className="size-4" /> Scegli file
                </Button>
                <Button disabled={importing} onClick={() => void importKey()}>
                  {importing ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
                  Carica chiave
                </Button>
              </div>
            </div>
            {profile?.encrypted_private_key && (
              <Button variant="secondary" onClick={downloadBackup}>
                <Download className="size-4" /> Scarica backup cifrato
              </Button>
            )}
          </div>
        </section>

        <section className="panel p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <PenLine className="size-4 text-primary" /> Firme salvate
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Salva più firme (lavoro, personale, ecc.) e scegli quella predefinita da aggiungere ai
            nuovi messaggi.
          </p>

          <ul className="mt-4 space-y-3">
            {sig.signatures.map((s) => (
              <li key={s.id} className="rounded-lg border border-border bg-surface p-4">
                {editId === s.id ? (
                  <div className="space-y-3">
                    <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
                    <Textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      rows={4}
                    />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => void saveEdit()}>
                        <Check className="size-4" /> Salva
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => setEditId(null)}>
                        Annulla
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        {s.name}
                        {s.is_default && (
                          <span className="rounded-full border border-primary px-2 py-0.5 text-xs text-primary">
                            predefinita
                          </span>
                        )}
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => void sig.setDefault(s.id)}
                          className="text-muted-foreground transition-colors hover:text-primary"
                          aria-label={`Imposta ${s.name} come predefinita`}
                        >
                          <Star className={s.is_default ? "size-4 text-primary" : "size-4"} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditId(s.id);
                            setEditName(s.name);
                            setEditContent(s.content);
                          }}
                          className="text-muted-foreground transition-colors hover:text-primary"
                          aria-label={`Modifica ${s.name}`}
                        >
                          <PenLine className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void sig.remove(s.id)}
                          className="text-muted-foreground transition-colors hover:text-destructive"
                          aria-label={`Elimina ${s.name}`}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </div>
                    <pre className="mt-2 whitespace-pre-wrap font-sans text-sm text-muted-foreground">
                      {s.content}
                    </pre>
                  </>
                )}
              </li>
            ))}
            {!sig.loading && sig.signatures.length === 0 && (
              <li className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Nessuna firma salvata.
              </li>
            )}
          </ul>

          <div className="mt-5 space-y-3">
            <Label htmlFor="sig-name">Nuova firma</Label>
            <Input
              id="sig-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nome (es. Lavoro)"
            />
            <Textarea
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              rows={4}
              placeholder={"Nome Cognome\nMailCripty — posta cifrata"}
            />
            <Button disabled={creating} onClick={() => void addSignature()}>
              {creating ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
              Salva firma
            </Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
