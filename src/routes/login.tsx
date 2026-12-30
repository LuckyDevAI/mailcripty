import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Fingerprint } from "lucide-react";
import { RevealPasswordInput } from "@/components/auth/RevealPasswordInput";
import { AppleSignInButton } from "@/components/auth/AppleSignInButton";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { Logo } from "@/components/brand/Logo";
import { useI18n } from "@/lib/i18n";
import {
  enrollLoginPasskey,
  hasLoginPasskey,
  isEmbedded,
  isPlatformAuthenticatorAvailable,
  loginWithPasskey,
  offerCredentialSave,
} from "@/lib/passkey";
import { useSiteEdition } from "@/lib/site-edition-context";
import { EditionMark } from "@/components/layout/EditionMark";
import { mfaPending } from "@/lib/mfa";
import { signInWithAddress } from "@/lib/directory.functions";
import { goToPendingNext, rememberNext } from "@/lib/mcp-return";
import { ForgotPasswordBox } from "@/components/auth/ForgotPasswordBox";
import { isIOSApp } from "@/lib/platform";
import {
  COMPLETE_ACCOUNT_PATH,
  destinationAfterOAuth,
  oauthRedirectUri,
} from "@/lib/oauth-account";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Accedi — MAILCRIPTY" },
      {
        name: "description",
        content: "Accedi a MAILCRIPTY con Apple, email e password oppure con la biometria del dispositivo.",
      },
      { property: "og:title", content: "Accedi — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Accesso rapido alla tua casella cifrata con Apple, email o biometria.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://mailcripty.com/login" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://mailcripty.com/login" }],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { t } = useI18n();
  const { mailDomain } = useSiteEdition();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [canPasskey, setCanPasskey] = useState(false);
  const [savedPasskey, setSavedPasskey] = useState(false);
  const [remember, setRemember] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [iosBiometrics, setIosBiometrics] = useState(false);

  useEffect(() => {
    setIosBiometrics(isIOSApp());
    setSavedPasskey(hasLoginPasskey());
    void isPlatformAuthenticatorAvailable().then((ok) => setCanPasskey(ok && !isEmbedded()));
  }, []);

  const finishOAuth = async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      setLoading(false);
      toast.error(t("err.signin"), { description: "Sessione Apple non disponibile. Riprova." });
      return;
    }
    const pending = await mfaPending();
    if (pending) rememberNext(COMPLETE_ACCOUNT_PATH);
    setLoading(false);
    navigate({ to: destinationAfterOAuth(pending), replace: true });
  };

  const onOAuth = async (provider: "apple" | "google") => {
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
      await finishOAuth();
    } catch (error) {
      setLoading(false);
      toast.error(t("err.signin"), {
            description: error instanceof Error ? error.message : t("err.signin"),
      });
    }
  };

  const doLogin = async (typed: string, pwd: string, enroll: boolean) => {
    setLoading(true);
    const res = await signInWithAddress({ data: { address: typed, password: pwd } }).catch(() => null);
    const { data: sess, error } = res?.ok
      ? await supabase.auth.setSession({ access_token: res.access_token, refresh_token: res.refresh_token })
      : { data: null, error: new Error(res?.error ?? "Credenziali non valide") };
    const email = sess?.user?.email ?? typed;
    if (error) {
      setLoading(false);
      toast.error(t("err.signin"), { description: error.message });
      setShowForgot(true);
      return;
    }
    if (enroll) {
      try {
        await enrollLoginPasskey({ email, password: pwd });
        setSavedPasskey(true);
        toast.success("Accesso biometrico attivato: la prossima volta accedi con un tocco");
      } catch (e) {
        toast.error("Accesso biometrico non attivato", { description: (e as Error).message });
      }
    } else {
      await offerCredentialSave(email, pwd);
    }
    setLoading(false);
    if (await mfaPending()) {
      navigate({ to: "/verifica-2fa", replace: true });
      return;
    }
    if (goToPendingNext()) return;
    navigate({ to: "/mailcripty", replace: true });
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = username.trim().toLowerCase();
    if (raw && !password) {
      setShowForgot(true);
      return;
    }
    if (!raw) return;
    const typed = raw.includes("@") ? raw : raw + mailDomain;
    await doLogin(typed, password, remember && canPasskey);
  };

  const onPasskey = async () => {
    try {
      const p = await loginWithPasskey();
      await doLogin(p.email, p.password, false);
    } catch (e) {
      toast.error("Accesso biometrico non riuscito", { description: (e as Error).message });
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-start px-6 pt-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo size={48} withWordmark />
        </div>
        <div className="mb-4 flex justify-center"><EditionMark /></div>
        <h1 className="mb-6 text-center text-2xl font-semibold">{t("auth.signinTitle")}</h1>
        <div className="grid gap-3">
          <AppleSignInButton disabled={loading} onClick={() => void onOAuth("apple")} />
          <GoogleSignInButton disabled={loading} onClick={() => void onOAuth("google")} />
        </div>
        <div className="my-5 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> {t("auth.or")} <span className="h-px flex-1 bg-border" />
        </div>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <Label htmlFor="login-username">{t("auth.emailLabel")}</Label>
            <Input
              id="login-username"
              name="username"
              autoComplete="username webauthn"
              placeholder={`nome${mailDomain}`}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="login-password">{t("auth.passLabel")}</Label>
            <RevealPasswordInput
              id="login-password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {canPasskey && !savedPasskey && (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              {iosBiometrics
                ? "Attiva Face ID / Touch ID su questo dispositivo"
                : "Attiva l’accesso biometrico su questo dispositivo"}
            </label>
          )}
          <Button
            type="submit"
            className="h-auto min-h-10 w-full whitespace-pre-line text-balance px-4 py-2.5 text-center leading-snug"
            disabled={loading}
          >
            {loading ? t("auth.wait") : t("auth.signin")}
          </Button>
          {savedPasskey && (
            <Button type="button" variant="outline" className="min-h-11 w-full" disabled={loading} onClick={onPasskey}>
              <Fingerprint className="size-4" />
              {iosBiometrics ? "Accedi con Face ID / Touch ID" : "Accedi con biometria"}
            </Button>
          )}
          {!showForgot && (
            <button type="button" className="block w-full text-center text-sm text-destructive underline underline-offset-4" onClick={() => setShowForgot(true)}>
              Password dimenticata, crea nuova Password
            </button>
          )}
        </form>
        {showForgot && (
          <ForgotPasswordBox initialEmail={username.trim() ? (username.includes("@") ? username.trim().toLowerCase() : username.trim().toLowerCase() + mailDomain) : ""} />
        )}
        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link to="/" className="underline underline-offset-4">
            {t("auth.newUser")}
          </Link>
        </p>
      </div>
    </main>
  );
}
