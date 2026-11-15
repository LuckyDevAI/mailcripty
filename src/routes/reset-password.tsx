import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";
import { PasswordField, passwordStrong } from "@/components/auth/PasswordField";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Crea nuova Password — MailCripty" },
      { name: "description", content: "Crea o modifica la password di accesso al tuo account MailCripty dal link ricevuto via email." },
      { property: "og:title", content: "Crea nuova Password — MailCripty" },
      { property: "og:description", content: "Imposta una nuova password di accesso a MailCripty." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN" || event === "INITIAL_SESSION")) setReady(true);
    });
    void supabase.auth.getSession().then(({ data }) => { if (data.session) setReady(true); });
    return () => sub.subscription.unsubscribe();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordStrong(password)) {
      toast.error("Usa almeno 20 caratteri, con un numero e un simbolo");
      return;
    }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) {
      toast.error("Password non salvata", { description: error.message });
      return;
    }
    toast.success("Nuova password salvata");
    navigate({ to: "/mailcripty", replace: true });
  };

  return (
    <main className="flex min-h-screen flex-col items-center px-6 pt-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center"><Logo size={48} withWordmark /></div>
        <h1 className="mb-4 text-center text-2xl font-semibold">Crea nuova Password</h1>
        {ready ? (
          <form className="space-y-4" onSubmit={save}>
            <PasswordField value={password} onChange={setPassword} mode="signup" />
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? "Salvataggio…" : "Salva nuova password e accedi"}
            </Button>
          </form>
        ) : (
          <p className="text-center text-sm text-muted-foreground">
            Apri questa pagina dal link ricevuto via email. Se il link è scaduto, richiedine uno nuovo dalla pagina di accesso.
          </p>
        )}
      </div>
    </main>
  );
}
