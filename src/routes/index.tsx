import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PLAN_LIST } from "@/lib/plans";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { KeyRound, Lock, MailCheck, ServerOff, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { AdSlot } from "@/components/ads/AdSlot";
import { DesktopDownloads } from "@/components/desktop/DesktopDownloads";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MAILCRIPTY — Posta cifrata end-to-end" },
      {
        name: "description",
        content:
          "MAILCRIPTY protegge i tuoi messaggi con cifratura end-to-end: le chiavi restano nel tuo browser, il server conserva solo blob illeggibili.",
      },
      { property: "og:title", content: "MAILCRIPTY — Posta cifrata end-to-end" },
      {
        property: "og:description",
        content:
          "Accedi con email, Google o Apple e sblocca la tua cassaforte con la Master Password. Architettura zero-knowledge.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: ShieldCheck, title: "Cifratura ibrida", text: "AES-256-GCM per il testo, RSA-OAEP 2048 per le chiavi." },
  { icon: ServerOff, title: "Zero-knowledge", text: "La chiave privata è cifrata con la tua Master Password." },
  { icon: KeyRound, title: "Chiavi in RAM", text: "Al logout la chiave privata sparisce dalla memoria." },
];

function Landing() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [confirmSent, setConfirmSent] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) navigate({ to: "/mail", replace: true });
      else setChecking(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) {
        navigate({ to: "/mail", replace: true });
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [navigate]);

  const handleOAuth = async (provider: "google" | "apple") => {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setLoading(false);
      toast.error("Accesso non riuscito", { description: result.error.message });
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/mail", replace: true });
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Inserisci email e password");
      return;
    }
    setLoading(true);
    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      setLoading(false);
      if (error) {
        toast.error("Registrazione non riuscita", { description: error.message });
        return;
      }
      if (!data.session) {
        setConfirmSent(true);
        return;
      }
      navigate({ to: "/mail", replace: true });
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) {
        toast.error("Accesso non riuscito", { description: error.message });
        return;
      }
      navigate({ to: "/mail", replace: true });
    }
  };

  if (checking) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4">
        <Logo size={64} />
        <p className="font-mono text-sm text-muted-foreground">Verifica sessione…</p>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Logo size={36} withWordmark tagline />
          <span className="hidden font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground sm:inline">
            zero-knowledge
          </span>
        </div>
      </header>
      <main className="grid-lines flex-1">
      <div className="mx-auto w-full max-w-6xl px-6 pt-4">
        <AdSlot />
      </div>
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-6 pb-14 pt-8 lg:grid-cols-[1.05fr_.95fr] lg:items-center">
        <section>
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            <Lock className="size-3" /> end-to-end encrypted
          </span>
          <div className="mt-6 flex items-center gap-4">
            <Logo size={64} />
            <h1 className="font-mono text-5xl font-bold tracking-tight sm:text-6xl">
              <span className="text-gradient">MAILCRIPTY</span>
            </h1>
          </div>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted-foreground">
            Posta elettronica con cifratura end-to-end reale. Le chiavi si generano nel tuo browser:
            il server custodisce soltanto blob cifrati che nessuno — nemmeno noi — può leggere.
          </p>

          <ul className="mt-10 space-y-4">
            {features.map((f) => (
              <li key={f.title} className="flex items-start gap-4">
                <span className="mt-0.5 rounded-lg border border-border bg-surface-raised p-2 text-primary">
                  <f.icon className="size-5" />
                </span>
                <div>
                  <p className="font-medium">{f.title}</p>
                  <p className="text-sm text-muted-foreground">{f.text}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-10 rounded-xl border border-border bg-surface-raised p-5">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Piani di spazio
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              {PLAN_LIST.map((p) => (
                <span
                  key={p.tier}
                  className="rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                >
                  <span className="font-mono font-semibold">{p.name}</span>{" "}
                  <span className="text-muted-foreground">
                    {p.quotaLabel} · {p.priceLabel}
                  </span>
                </span>
              ))}
            </div>
            <Link
              to="/piani"
              className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.16em] text-primary hover:underline"
            >
              Confronta i piani <Sparkles className="size-3.5" />
            </Link>
          </div>
        </section>

        <section className="panel p-8">
          {confirmSent ? (
            <div className="space-y-4 text-center">
              <MailCheck className="mx-auto size-10 text-success" />
              <h2 className="text-xl font-semibold">Conferma la tua email</h2>
              <p className="text-sm text-muted-foreground">
                Ti abbiamo inviato un link a <span className="font-mono">{email}</span>. Aprilo per
                attivare l'account, poi torna qui per generare le tue chiavi.
              </p>
              <Button variant="outline" className="w-full" onClick={() => setConfirmSent(false)}>
                Torna al login
              </Button>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-semibold">
                {mode === "signup" ? "Crea il tuo account" : "Accedi alla cassaforte"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                L'accesso identifica te; la Master Password sblocca le chiavi.
              </p>

              <form className="mt-6 space-y-4" onSubmit={handleEmailAuth}>
                <div className="space-y-2">
                  <Label htmlFor="email">Email Cript</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="info@domain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password account</Label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Attendere…" : mode === "signup" ? "Registrati" : "Accedi"}
                </Button>
              </form>

              <Button
                type="button"
                variant="gold"
                className="mt-5 w-full"
                onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
              >
                {mode === "signup" ? "Ho già un account" : "Registrati nuovo Utente"}
              </Button>

              <div className="my-6 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> oppure <span className="h-px flex-1 bg-border" />
              </div>

              <div className="grid gap-3">
                <Button
                  variant="secondary"
                  className="w-full"
                  disabled={loading}
                  onClick={() => handleOAuth("google")}
                >
                  Continua con Google
                </Button>
                <Button
                  variant="secondary"
                  className="w-full"
                  disabled={loading}
                  onClick={() => handleOAuth("apple")}
                >
                  Continua con Apple
                </Button>
              </div>
            </>
          )}
        </section>
      </div>
      <DesktopDownloads />
      </main>
      <SiteFooter />
    </div>
  );
}
