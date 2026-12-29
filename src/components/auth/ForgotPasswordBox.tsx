import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TurnstileWidget } from "@/components/contact/TurnstileWidget";
import { requestPasswordReset } from "@/lib/directory.functions";
import { useI18n } from "@/lib/i18n";
import { TURNSTILE_ENABLED, resetTurnstile } from "@/lib/turnstile";

export function ForgotPasswordBox({ initialEmail }: { initialEmail: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [token, setToken] = useState("");
  const widget = useRef<string | null>(null);
  const { t } = useI18n();
  useEffect(() => setEmail(initialEmail), [initialEmail]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const address = email.trim().toLowerCase();
    if (!address.includes("@")) {
      toast.error("Inserisci un indirizzo email valido");
      return;
    }
    setSending(true);
    try {
      const result = await requestPasswordReset({ data: { address, origin: window.location.origin, token } });
      if (result.ok) {
        setSent(true);
        return;
      }
      toast.error(t("contact.captcha"));
      setToken("");
      resetTurnstile(widget.current);
    } catch {
      toast.error("Invio non riuscito, riprova tra poco");
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={send} className="mt-4 space-y-3 rounded-lg border border-destructive/50 bg-surface p-4">
      <p className="font-semibold text-destructive">Password dimenticata, crea nuova Password</p>
      {sent ? (
        <p className="text-sm text-muted-foreground">
          Se l'indirizzo è registrato, riceverai a breve un'email con il link per creare la nuova password. Controlla anche la cartella spam.
        </p>
      ) : (
        <>
          <div className="space-y-2">
            <Label htmlFor="reset-email">Email a cui inviare il link</Label>
            <Input id="reset-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@mailcripty.com" />
          </div>
          <TurnstileWidget onToken={setToken} onWidget={(id) => (widget.current = id)} />
          <Button type="submit" variant="outline" className="h-auto w-full whitespace-normal py-2" disabled={sending || (TURNSTILE_ENABLED && !token)}>
            {sending ? "Invio in corso…" : "Invia link per creare/modificare la password"}
          </Button>
        </>
      )}
    </form>
  );
}
