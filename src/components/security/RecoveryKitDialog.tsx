import { useState } from "react";
import { Copy, Download, LifeBuoy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/**
 * Recovery Kit obbligatorio: mostra il codice di ripristino e blocca l'accesso
 * finché l'utente non lo scarica/copia e conferma di averlo conservato.
 */
export function RecoveryKitDialog({
  code,
  email,
  onDone,
}: {
  code: string;
  email: string;
  onDone: () => void;
}) {
  const [saved, setSaved] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const download = () => {
    const text = [
      "MAILCRIPTY - KIT DI RIPRISTINO / RECOVERY KIT",
      "",
      `Account: ${email}`,
      `Creato il: ${new Date().toLocaleString()}`,
      "",
      "CODICE DI RIPRISTINO:",
      code,
      "",
      "Serve a reimpostare la Master Password senza perdere le email.",
      "Conservalo offline (stampato o in un gestore di password).",
      "Chi possiede questo codice puo' leggere la tua posta: non condividerlo.",
      "MailCripty non conosce questo codice e non puo' recuperarlo.",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "MailCripty-Recovery-Kit.txt";
    a.click();
    URL.revokeObjectURL(url);
    setSaved(true);
  };

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    toast.success("Codice copiato");
    setSaved(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 p-4 backdrop-blur">
      <div className="panel w-full max-w-lg space-y-5 p-8" role="dialog" aria-modal="true">
        <div className="flex items-center gap-2">
          <LifeBuoy className="size-6 text-gold" />
          <h2 className="text-lg font-semibold">Il tuo Kit di ripristino</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Se dimentichi la Master Password, questo codice è l'unico modo per reimpostarla senza
          perdere le email. MailCripty non lo conosce e non può recuperarlo. Se avevi già un codice,
          non è più valido: conserva questo.
        </p>
        <p className="select-all break-all rounded-lg border border-gold/50 bg-surface-raised p-4 text-center font-mono text-lg font-semibold tracking-wider">
          {code}
        </p>
        <div className="flex gap-2">
          <Button className="flex-1" onClick={download}>
            <Download className="size-4" /> Scarica
          </Button>
          <Button variant="outline" className="flex-1" onClick={() => void copy()}>
            <Copy className="size-4" /> Copia
          </Button>
        </div>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
          />
          Ho conservato il codice in un luogo sicuro. Capisco che senza di esso e senza Master
          Password le mie email sono irrecuperabili.
        </label>
        <Button className="w-full" variant="gold" disabled={!saved || !confirmed} onClick={onDone}>
          Continua
        </Button>
      </div>
    </div>
  );
}
