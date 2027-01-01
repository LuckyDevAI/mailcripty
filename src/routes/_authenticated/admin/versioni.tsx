import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Rocket, Trash2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  doubleSignatureActive,
  invalidSignatures,
  postQuantumActive,
  requiredRoles,
  updatePayload,
  type SignatureRole,
} from "@/lib/desktop-signing";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";

export const Route = createFileRoute("/_authenticated/admin/versioni")({
  head: () => ({
    meta: [
      { title: "Versioni desktop — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Carica i pacchetti Windows, macOS e Linux e pubblica manualmente un aggiornamento dell'app desktop MAILCRIPTY.",
      },
      { property: "og:title", content: "Versioni desktop — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Gestione manuale delle release dell'app desktop MAILCRIPTY.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VersionsPage,
});

const PLATFORMS = [
  { id: "win32", label: "Windows" },
  { id: "darwin", label: "macOS" },
  { id: "linux", label: "Linux" },
] as const;

type Platform = (typeof PLATFORMS)[number]["id"];

const SIGNATURES = {
  release: { column: "signature", label: "Firma di rilascio" },
  approval: { column: "second_signature", label: "Firma di approvazione" },
  releasePq: { column: "release_pq_signature", label: "Firma post-quantistica di rilascio" },
  approvalPq: { column: "approval_pq_signature", label: "Firma post-quantistica di approvazione" },
} as const satisfies Record<SignatureRole, { column: string; label: string }>;

const NO_SIGNATURES = {
  signature: "",
  second_signature: "",
  release_pq_signature: "",
  approval_pq_signature: "",
};

type Pkg = {
  id: string;
  platform: Platform;
  object_path: string;
  size_bytes: number;
  sha256: string;
} & typeof NO_SIGNATURES;

type Release = {
  id: string;
  version: string;
  notes: string;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  packages: Pkg[];
};

async function sha256Hex(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function formatBytes(n: number): string {
  if (!n) return "—";
  const mb = n / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

function VersionsPage() {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [releases, setReleases] = useState<Release[]>([]);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("desktop_releases")
      .select("id, version, notes, is_published, published_at, created_at, desktop_packages(*)")
      .order("created_at", { ascending: false });
    if (error) toast.error("Caricamento versioni non riuscito", { description: error.message });
    setReleases(
      (data ?? []).map((r) => ({
        id: r.id,
        version: r.version,
        notes: r.notes,
        is_published: r.is_published,
        published_at: r.published_at,
        created_at: r.created_at,
        packages: (r.desktop_packages ?? []) as unknown as Pkg[],
      })),
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        void navigate({ to: "/", replace: true });
        return;
      }
      const { data: admin } = await supabase.rpc("has_role", {
        _user_id: u.user.id,
        _role: "admin",
      });
      setIsAdmin(Boolean(admin));
      if (admin) void load();
      else setLoading(false);
    })();
  }, [load, navigate]);

  async function createRelease() {
    const v = version.trim();
    if (!/^\d+\.\d+\.\d+$/.test(v)) {
      toast.error("Versione non valida", { description: "Usa il formato 1.0.2" });
      return;
    }
    setBusy("create");
    const { error } = await supabase.from("desktop_releases").insert({ version: v, notes });
    setBusy(null);
    if (error) {
      toast.error("Creazione non riuscita", { description: error.message });
      return;
    }
    setVersion("");
    setNotes("");
    toast.success(`Versione ${v} creata`);
    void load();
  }

  async function uploadPackage(release: Release, platform: Platform, file: File) {
    setBusy(`${release.id}-${platform}`);
    try {
      const hash = await sha256Hex(file);
      const path = `${release.version}/${platform}/${file.name}`;
      const { error: upErr } = await supabase.storage
        .from("desktop-releases")
        .upload(path, file, { upsert: true, contentType: file.type || "application/octet-stream" });
      if (upErr) throw upErr;
      const { error } = await supabase.from("desktop_packages").upsert(
        {
          release_id: release.id,
          platform,
          object_path: path,
          size_bytes: file.size,
          sha256: hash,
          // Le firme valgono per un solo file: un nuovo pacchetto va firmato di nuovo.
          ...NO_SIGNATURES,
        },
        { onConflict: "release_id,platform" },
      );
      if (error) throw error;
      toast.success(`Pacchetto ${platform} caricato`, { description: `SHA-256 ${hash.slice(0, 16)}…` });
      void load();
    } catch (err) {
      toast.error("Caricamento non riuscito", { description: (err as Error).message });
    } finally {
      setBusy(null);
    }
  }

  async function saveSignature(pkg: Pkg, role: SignatureRole, value: string) {
    const patch: Partial<typeof NO_SIGNATURES> = { [SIGNATURES[role].column]: value };
    const { error } = await supabase
      .from("desktop_packages")
      .update(patch)
      .eq("id", pkg.id);
    if (error) toast.error("Firma non salvata", { description: error.message });
    else {
      toast.success("Firma salvata");
      void load();
    }
  }

  async function publish(release: Release) {
    const missing = PLATFORMS.filter((p) => !release.packages.some((k) => k.platform === p.id));
    if (missing.length) {
      toast.error("Pacchetti mancanti", {
        description: `Carica anche: ${missing.map((m) => m.label).join(", ")}`,
      });
      return;
    }
    const problems: string[] = [];
    for (const p of release.packages) {
      const invalid = await invalidSignatures(
        updatePayload(release.version, p.platform, p.sha256),
        {
          release: p.signature,
          approval: p.second_signature,
          releasePq: p.release_pq_signature,
          approvalPq: p.approval_pq_signature,
        },
      );
      const label = PLATFORMS.find((x) => x.id === p.platform)?.label ?? p.platform;
      for (const role of invalid) problems.push(`${label}: ${SIGNATURES[role].label.toLowerCase()}`);
    }
    if (problems.length) {
      toast.error("Firme mancanti o non valide", { description: problems.join(" · ") });
      return;
    }
    setBusy(`publish-${release.id}`);
    await supabase
      .from("desktop_releases")
      .update({ is_published: false })
      .neq("id", release.id);
    const { error } = await supabase
      .from("desktop_releases")
      .update({ is_published: true, published_at: new Date().toISOString() })
      .eq("id", release.id);
    setBusy(null);
    if (error) toast.error("Pubblicazione non riuscita", { description: error.message });
    else {
      toast.success(`Versione ${release.version} pubblicata`, {
        description: "Le app desktop la vedranno al prossimo controllo o subito da Aiuto → Controlla aggiornamenti.",
      });
      void load();
    }
  }

  async function removeRelease(release: Release) {
    if (!confirm(`Eliminare la versione ${release.version}?`)) return;
    const { error } = await supabase.from("desktop_releases").delete().eq("id", release.id);
    if (error) toast.error("Eliminazione non riuscita", { description: error.message });
    else void load();
  }

  if (isAdmin === false) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center">
        <p className="text-sm text-muted-foreground">Accesso riservato agli amministratori.</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <Logo size={32} withWordmark />
          <Link to="/admin" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-3" /> Pannello admin
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-6 py-8">
        <div>
          <h1 className="font-mono text-2xl font-bold tracking-tight">Versioni app desktop</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Carica i pacchetti Windows, macOS e Linux, incolla le firme digitali e pubblica
            l'aggiornamento: le app desktop lo ricevono senza attendere una nuova build.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {doubleSignatureActive
              ? "Doppia firma attiva: ogni pacchetto richiede la firma di rilascio e quella di approvazione, fatte con due chiavi diverse."
              : "Doppia firma non ancora attiva: manca la chiave pubblica di approvazione. Per ora vale la sola firma di rilascio."}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {postQuantumActive
              ? "Firme post-quantistiche attive: ogni pacchetto richiede anche le due firme ML-DSA-87."
              : "Firme post-quantistiche non ancora attive: mancano le chiavi pubbliche ML-DSA-87 di rilascio e di approvazione."}
          </p>
        </div>

        <section className="panel space-y-3 p-4">
          <h2 className="font-mono text-sm uppercase tracking-[0.16em] text-muted-foreground">
            Nuova versione
          </h2>
          <div className="grid gap-3 sm:grid-cols-[160px_1fr_auto]">
            <Input placeholder="1.0.2" value={version} onChange={(e) => setVersion(e.target.value)} />
            <Textarea
              placeholder="Note di rilascio mostrate nella finestra di aggiornamento"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
            <Button onClick={() => void createRelease()} disabled={busy === "create"}>
              {busy === "create" ? <Loader2 className="size-4 animate-spin" /> : "Crea"}
            </Button>
          </div>
        </section>

        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4">
            {releases.map((r) => (
              <section key={r.id} className="panel space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-lg font-semibold">
                      {r.version}{" "}
                      {r.is_published && (
                        <span className="ml-1 rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
                          pubblicata
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">{r.notes || "Nessuna nota"}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => void publish(r)}
                      disabled={busy === `publish-${r.id}` || r.is_published}
                      className="gap-1"
                    >
                      <Rocket className="size-3" /> Pubblica ora
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => void removeRelease(r)}>
                      <Trash2 className="size-3" />
                    </Button>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-3">
                  {PLATFORMS.map((p) => {
                    const pkg = r.packages.find((k) => k.platform === p.id);
                    return (
                      <div key={p.id} className="rounded-xl border border-border bg-surface-raised p-3">
                        <p className="font-mono text-sm font-semibold">{p.label}</p>
                        {pkg ? (
                          <>
                            <p className="mt-1 break-all text-[11px] text-muted-foreground">
                              {pkg.object_path}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {formatBytes(pkg.size_bytes)} · sha256 {pkg.sha256.slice(0, 12)}…
                            </p>
                            {requiredRoles().map((role) => {
                              const { column, label } = SIGNATURES[role];
                              return (
                                <Input
                                  key={`${role}-${pkg.sha256}`}
                                  className="mt-2 h-8 text-[11px]"
                                  aria-label={`${label} ${p.label}`}
                                  placeholder={`${label} (base64)`}
                                  defaultValue={pkg[column]}
                                  onBlur={(e) => {
                                    const value = e.target.value.trim();
                                    if (value !== pkg[column]) void saveSignature(pkg, role, value);
                                  }}
                                />
                              );
                            })}
                            <p className="mt-2 text-[11px] text-muted-foreground">Testo da firmare:</p>
                            <code className="block select-all break-all text-[11px]">
                              {updatePayload(r.version, p.id, pkg.sha256)}
                            </code>
                          </>
                        ) : (
                          <p className="mt-1 text-[11px] text-muted-foreground">Nessun pacchetto</p>
                        )}
                        <label className="mt-2 inline-flex cursor-pointer items-center gap-1 text-[11px] text-primary">
                          <Upload className="size-3" />
                          {busy === `${r.id}-${p.id}` ? "Caricamento…" : "Carica pacchetto"}
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void uploadPackage(r, p.id, f);
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
            {!releases.length && (
              <p className="text-sm text-muted-foreground">Nessuna versione caricata.</p>
            )}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
