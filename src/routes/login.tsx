import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Logo } from "@/components/brand/Logo";
import { useI18n } from "@/lib/i18n";
import { offerCredentialSave } from "@/lib/passkey";
import { MAIL_DOMAIN } from "@/components/auth/HandleField";
import { mfaPending } from "@/lib/mfa";
import { signInWithAddress } from "@/lib/directory.functions";
import { goToPendingNext } from "@/lib/mcp-return";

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
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = username.trim().toLowerCase();
    if (!raw || !password) return;
    const typed = raw.includes("@") ? raw : raw + MAIL_DOMAIN;
    setLoading(true);
    // I punti non contano su @mailcripty.com: risolviamo l'indirizzo reale.
    const res = await signInWithAddress({ data: { address: typed, password } }).catch(() => null);
    const { data: sess, error } = res?.ok
      ? await supabase.auth.setSession({ access_token: res.access_token, refresh_token: res.refresh_token })
      : { data: null, error: new Error(res?.error ?? "Credenziali non valide") };
    const email = sess?.user?.email ?? typed;
    setLoading(false);
    if (error) {
      toast.error(t("err.signin"), { description: error.message });
      return;
    }
    await offerCredentialSave(email, password);
    if (await mfaPending()) {
      navigate({ to: "/verifica-2fa", replace: true });
      return;
    }
    if (goToPendingNext()) return;
    navigate({ to: "/mailcripty", replace: true });
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-start px-6 pt-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo size={48} withWordmark />
        </div>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <Label htmlFor="login-username">{t("auth.emailLabel")}</Label>
            <Input
              id="login-username"
              name="username"
              autoComplete="username webauthn"
              placeholder={`nome${MAIL_DOMAIN}`}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="login-password">{t("auth.passLabel")}</Label>
            <Input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button
            type="submit"
            className="h-auto min-h-10 w-full whitespace-pre-line text-balance px-4 py-2.5 text-center leading-snug"
            disabled={loading}
          >
            {loading ? t("auth.wait") : t("auth.signin")}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link to="/" className="underline underline-offset-4">
            {t("auth.newUser")}
          </Link>
        </p>
      </div>
    </main>
  );
}
