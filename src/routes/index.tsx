import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PLAN_LIST } from "@/lib/plans";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Fingerprint, KeyRound, Lock, MailCheck, ServerOff, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteNav } from "@/components/layout/SiteNav";
import { EditionMark } from "@/components/layout/EditionMark";
import { LanguagePicker } from "@/components/layout/LanguagePicker";
import { useSiteEdition } from "@/lib/site-edition-context";
import { DesktopDownloads } from "@/components/desktop/DesktopDownloads";
import { useI18n } from "@/lib/i18n";
import {
  enrollLoginPasskey,
  offerCredentialSave,
  hasLoginPasskey,
  isEmbedded,
  isPlatformAuthenticatorAvailable,
  loginWithPasskey,
} from "@/lib/passkey";
import { mfaPending } from "@/lib/mfa";
import { HandleField, type HandleStatus } from "@/components/auth/HandleField";
import { PasswordField } from "@/components/auth/PasswordField";
import { ForgotPasswordBox } from "@/components/auth/ForgotPasswordBox";
import { AppleSignInButton } from "@/components/auth/AppleSignInButton";
import { isIOSApp } from "@/lib/platform";
import { rememberNext } from "@/lib/mcp-return";
import {
  COMPLETE_ACCOUNT_PATH,
  destinationAfterOAuth,
  destinationForExistingSession,
  oauthRedirectUri,
} from "@/lib/oauth-account";
import { TurnstileWidget } from "@/components/contact/TurnstileWidget";
import { TURNSTILE_ENABLED } from "@/lib/turnstile";
import { verifySignupChallenge } from "@/lib/signup-guard.functions";
import { signInWithAddress } from "@/lib/directory.functions";
import { getSiteEdition } from "@/lib/site-edition.functions";
import { SITE_EDITIONS, SIGNUP_MAIL_DOMAIN } from "@/lib/site-edition";

export const Route = createFileRoute("/")({
  loader: () => getSiteEdition(),
  head: ({ loaderData }) => {
    const eu = loaderData === "european";
    const title = eu ? "MailCripty Europa — Email cifrata, Made in UE" : "MailCripty International — End-to-end encrypted Email";
    const description = eu
      ? "Edizione europea MailCripty: account condiviso, Email cifrata end-to-end, prova di 30 giorni. Il dominio europeo non implica un'infrastruttura separata."
      : "MailCripty international edition: end-to-end encrypted Email, shared accounts, a 30-day trial and keys protected by your Master Password.";
    return ({
    meta: [
      { title },
      {
        name: "description",
        content: description,
      },
      { property: "og:title", content: title },
      {
        property: "og:description",
        content: description,
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: SITE_EDITIONS[eu ? "european" : "international"].origin }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "SoftwareApplication", name: eu ? "MailCripty Europa" : "MailCripty International", applicationCategory: "CommunicationApplication", operatingSystem: "Web, Windows, macOS, Linux", url: SITE_EDITIONS[eu ? "european" : "international"].origin, description }) }],
  });
  },
  component: Landing,
});

function Landing() {
  const { t } = useI18n();
  const { mailDomain } = useSiteEdition();
  const features = [
    { icon: ShieldCheck, key: "hybrid" },
    { icon: ServerOff, key: "zk" },
    { icon: KeyRound, key: "ram" },
  ] as const;
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [confirmSent, setConfirmSent] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [handle, setHandle] = useState("");
  const [handleStatus, setHandleStatus] = useState<HandleStatus>("idle");
  const [humanToken, setHumanToken] = useState("");
  const [savedPasskey, setSavedPasskey] = useState(false);
  const [canPasskey, setCanPasskey] = useState(false);
  const [remember, setRemember] = useState(false);
  const [iosBiometrics, setIosBiometrics] = useState(false);
  useEffect(() => {
    setIosBiometrics(isIOSApp());
    void isPlatformAuthenticatorAvailable().then((ok) => {
      setCanPasskey(ok && !isEmbedded());
      setSavedPasskey(ok && !isEmbedded() && hasLoginPasskey());
    });
  }, []);

  // All'apertura (anche su desktop) mostriamo sempre la schermata di accesso.




  useEffect(() => {
    let active = true;
    const fallback = setTimeout(() => {
      if (active) setChecking(false);
    }, 3000);
    supabase.auth
      .getUser()
      .then(async ({ data }) => {
        if (!active) return;
        if (!data.user) {
          setChecking(false);
          return;
        }
        const pending = await mfaPending();
        if (!active) return;
        if (pending) rememberNext("/mailcripty");
        navigate({ to: destinationForExistingSession(pending), replace: true });
      })
      .catch(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
      clearTimeout(fallback);
    };
  }, [navigate]);

  const handleOAuth = async (provider: "google" | "apple") => {
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: oauthRedirectUri(window.location.origin),
      });
      if (result.error) {
        setLoading(false);
        toast.error(t("err.signin"), { description: result.error.message });
        return;
      }
      if (result.redirected) return;
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) {
        setLoading(false);
        toast.error(t("err.signin"), { description: "Sessione non disponibile. Riprova." });
        return;
      }
      const pending = await mfaPending();
      if (pending) rememberNext(COMPLETE_ACCOUNT_PATH);
      setLoading(false);
      navigate({ to: destinationAfterOAuth(pending), replace: true });
    } catch (error) {
      setLoading(false);
      toast.error(t("err.signin"), {
        description: error instanceof Error ? error.message : "Accesso non riuscito",
      });
    }
  };

  const [showForgot, setShowForgot] = useState(false);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "signin" && email.trim() && !password) {
      setShowForgot(true);
      return;
    }
    const signupEmail = mode === "signup" ? handle + SIGNUP_MAIL_DOMAIN : email;
    if (!signupEmail || !password) {
      toast.error(t("err.missing"));
      return;
    }
    if (mode === "signup" && handleStatus !== "free") {
      toast.error(t("auth.handleTaken"));
      return;
    }
    setLoading(true);
    if (mode === "signup") {
      try {
        const check = await verifySignupChallenge({ data: { token: humanToken } });
        if (!check.ok) {
          setLoading(false);
          toast.error(t("contact.captcha"));
          return;
        }
      } catch {
        setLoading(false);
        toast.error(t("contact.captcha"));
        return;
      }
      const { data, error } = await supabase.auth.signUp({
        email: signupEmail,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      setLoading(false);
      if (error) {
        toast.error(t("err.signup"), { description: error.message });
        return;
      }
      if (!data.session) {
        setConfirmEmail(signupEmail);
        setConfirmSent(true);
        return;
      }
      await offerCredentialSave(signupEmail, password);
      navigate({ to: "/mailcripty", replace: true });
    } else {
      await signInWith(email, password, true, remember && canPasskey);
    }
  };

  const onPasskey = async () => {
    try {
      const p = await loginWithPasskey();
      setLoading(true);
      await signInWith(p.email, p.password, false, false);
    } catch (e) {
      setLoading(false);
      toast.error("Accesso con passkey non riuscito", { description: (e as Error).message });
    }
  };

  const signInWith = async (rawEmail: string, password: string, offerSave: boolean, enroll: boolean) => {
    const typed = rawEmail.trim().toLowerCase();
    const res = await signInWithAddress({
      data: { address: typed.includes("@") ? typed : typed + mailDomain, password },
    }).catch(() => null);
    const { data: sess, error } = res?.ok
      ? await supabase.auth.setSession({ access_token: res.access_token, refresh_token: res.refresh_token })
      : { data: null, error: new Error(res?.error ?? "Credenziali non valide") };
    const signinEmail = sess?.user?.email ?? typed;
    if (error) {
      setLoading(false);
      toast.error(t("err.signin"), { description: error.message });
      setShowForgot(true);
      return;
    }
    if (enroll) {
      try {
        await enrollLoginPasskey({ email: signinEmail, password });
        setSavedPasskey(true);
        toast.success("Accesso biometrico attivato: la prossima volta accedi con un tocco");
      } catch (error) {
        toast.error("Accesso biometrico non attivato", {
          description: error instanceof Error ? error.message : "Riprova",
        });
      }
    } else if (offerSave) {
      await offerCredentialSave(signinEmail, password);
    }
    setLoading(false);
    if (await mfaPending()) {
      navigate({ to: "/verifica-2fa", replace: true });
      return;
    }
    navigate({ to: "/mailcripty", replace: true });
  };

  if (checking) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4">
        <h1 className="sr-only">MailCripty — Email cifrata end-to-end, Made in UE</h1>
        <Logo size={64} />
        <p className="font-mono text-sm text-muted-foreground">{t("auth.checking")}</p>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex flex-col gap-2"><Logo size={36} withWordmark tagline /><EditionMark /></div>
          <div className="flex flex-wrap items-center gap-4">
            <SiteNav />
            <LanguagePicker />
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground lg:inline">
              {t("nav.zk")}
            </span>
          </div>
        </div>
      </header>
      <main className="grid-lines flex-1">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-6 pb-14 pt-8">
        <section className="panel p-8">
          {confirmSent ? (
            <div className="space-y-4 text-center">
              <MailCheck className="mx-auto size-10 text-success" />
              <h2 className="text-xl font-semibold">{t("auth.confirmTitle")}</h2>
              <p className="text-sm text-muted-foreground">
                {t("auth.confirmText", { email: confirmEmail || email })}
              </p>
              <Button variant="outline" className="w-full" onClick={() => setConfirmSent(false)}>
                {t("auth.back")}
              </Button>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-semibold">
                {mode === "signup" ? t("auth.signupTitle") : t("auth.signinTitle")}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">{t("auth.sub")}</p>
              {mode === "signup" && (
                <p className="mt-2 whitespace-pre-line text-sm font-medium text-gold">{t("auth.signupPitch")}</p>
              )}

              <div className="mt-6 grid gap-3">
                <AppleSignInButton disabled={loading} onClick={() => void handleOAuth("apple")} />
                <Button
                  variant="secondary"
                  className="h-11 w-full text-base"
                  disabled={loading}
                  onClick={() => void handleOAuth("google")}
                >
                  Continue with Google
                </Button>
              </div>
              <div className="my-5 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> {t("auth.or")} <span className="h-px flex-1 bg-border" />
              </div>

              <form className="space-y-4" onSubmit={handleEmailAuth}>
                {mode === "signup" ? (
                  <>
                    <HandleField
                      value={handle}
                      onChange={setHandle}
                      status={handleStatus}
                      onStatusChange={setHandleStatus}
                    />
                    <input
                      type="hidden"
                      name="username"
                      autoComplete="username"
                      value={handle ? handle + SIGNUP_MAIL_DOMAIN : ""}
                      readOnly
                    />
                  </>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="email">{t("auth.emailLabel")}</Label>
                    <Input
                      id="email"
                      name="username"
                      type="email"
                      autoComplete="username webauthn"
                      placeholder="info@domain.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                )}
                <PasswordField value={password} onChange={setPassword} mode={mode} />
                {mode === "signin" && canPasskey && !savedPasskey && (
                  <label className="flex items-center gap-2 text-sm text-muted-foreground">
                    <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                    {iosBiometrics
                      ? "Attiva Face ID / Touch ID su questo dispositivo"
                      : "Attiva l’accesso biometrico su questo dispositivo"}
                  </label>
                )}
                {mode === "signup" && TURNSTILE_ENABLED && (
                  <TurnstileWidget onToken={setHumanToken} />
                )}
                <Button
                  type="submit"
                  className="h-auto min-h-10 w-full whitespace-pre-line text-balance px-4 py-2.5 text-center leading-snug"
                  disabled={loading || (mode === "signup" && handleStatus !== "free")}
                >
                  {loading ? t("auth.wait") : mode === "signup" ? t("auth.signup") : t("auth.signin")}
                </Button>
                {mode === "signin" && savedPasskey && (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    disabled={loading}
                    onClick={() => void onPasskey()}
                  >
                    <Fingerprint className="size-4" />
                    {iosBiometrics ? "Accedi con Face ID / Touch ID" : "Accedi con biometria"}
                  </Button>
                )}
                {mode === "signin" && !showForgot && (
                  <button type="button" className="block w-full text-center text-sm text-destructive underline underline-offset-4" onClick={() => setShowForgot(true)}>
                    Password dimenticata, crea nuova Password
                  </button>
                )}
              </form>
              {mode === "signin" && showForgot && <ForgotPasswordBox initialEmail={email} />}

              <Button
                type="button"
                variant="gold"
                className="mt-5 w-full"
                onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
              >
                {mode === "signup" ? t("auth.haveAccount") : t("auth.newUser")}
              </Button>

            </>
          )}
        </section>

        <section>
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            <Lock className="size-3" /> {t("hero.badge")}
          </span>
          <div className="mt-6 flex items-center gap-4">
            <Logo size={64} />
            <h1 className="font-mono text-5xl font-bold tracking-tight sm:text-6xl">
              <span className="text-gradient">MAILCRIPTY</span>
            </h1>
          </div>
          <p className="mt-5 max-w-lg whitespace-pre-line text-lg leading-relaxed text-muted-foreground [text-wrap:normal]">
            {t("hero.desc")
              .split("\n")
              .map((line, i, arr) => (
                <span key={i} className={i === arr.length - 1 && arr.length > 1 ? "font-bold text-foreground" : undefined}>
                  {line}
                  {i < arr.length - 1 ? "\n" : null}
                </span>
              ))}
          </p>

          <ul className="mt-10 space-y-4">
            {features.map((f) => (
              <li key={f.key} className="flex items-start gap-4">
                <span className="mt-0.5 rounded-lg border border-border bg-surface-raised p-2 text-primary">
                  <f.icon className="size-5" />
                </span>
                <div>
                  <p className="font-medium">{t(`feat.${f.key}.t`)}</p>
                  <p className="text-sm text-muted-foreground">{t(`feat.${f.key}.d`)}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-10 rounded-xl border border-border bg-surface-raised p-5">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              {t("plans.block")}
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              {PLAN_LIST.map((p) => (
                <span
                  key={p.tier}
                  className="inline-flex flex-col gap-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                >
                  <span className="flex items-baseline gap-2">
                    <span className="font-mono font-semibold">{p.name}</span>
                    <span className="text-muted-foreground">{p.quotaLabel}</span>
                  </span>
                  {p.tier === "free" ? (
                    <span className="font-mono text-xs text-muted-foreground">
                      {t("plans.freeSuffix")}
                    </span>
                  ) : (
                    <span className="font-mono text-xs">
                      <span className="font-semibold whitespace-nowrap">{p.priceLabel}</span>
                    </span>
                  )}
                </span>
              ))}
            </div>

            <Link
              to="/piani"
              className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.16em] text-primary hover:underline"
            >
              {t("plans.compare")} <Sparkles className="size-3.5" />
            </Link>
          </div>
        </section>

      </div>
      <DesktopDownloads />
      </main>
      <SiteFooter />
    </div>
  );
}
