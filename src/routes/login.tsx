import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Fingerprint } from "lucide-react";
import { RevealPasswordInput } from "@/components/auth/RevealPasswordInput";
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
import { goToPendingNext } from "@/lib/mcp-return";
import { ForgotPasswordBox } from "@/components/auth/ForgotPasswordBox";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Accedi — MAILCRIPTY" },
      {
        name: "description",
        content: "Accedi a MAILCRIPTY con il tuo nome utente e la tua password: due campi, niente altro.",
      },
      { property: "og:title", content: "Accedi — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Accesso rapido alla tua casella cifrata MAILCRIPTY con nome utente e password.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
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

  useEffect(() => {
    setSavedPasskey(hasLoginPasskey());
    void isPlatformAuthenticatorAvailable().then((ok) => setCanPasskey(ok && !isEmbedded()));
  }, []);

  const doLogin = async (typed: string, pwd: string, enroll: boolean) => {
    setLoading(true);
    // I punti non contano su @mailcripty.com: risolviamo l'indirizzo reale.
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
        toast.success("Passkey attivata: la prossima volta accedi con un tocco");
      } catch (e) {
        toast.error("Passkey non attivata", { description: (e as Error).message });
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
    if (raw && !password) { setShowForgot(true); return; }
    if (!raw) return;
    const typed = raw.includes("@") ? raw : raw + mailDomain;
    await doLogin(typed, password, remember && canPasskey);
  };

  const onPasskey = async () => {
    try {
      const p = await loginWithPasskey();
      await doLogin(p.email, p.password, false);
    } catch (e) {
      toast.error("Accesso con passkey non riuscito", { description: (e as Error).message });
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
              Attiva l'accesso con passkey su questo dispositivo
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
            <Button type="button" variant="outline" className="w-full" disabled={loading} onClick={onPasskey}>
              <Fingerprint className="size-4" /> Accedi con passkey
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
