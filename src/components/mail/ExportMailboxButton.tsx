import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { buildMailboxArchive, downloadBlob, type EmlMessage } from "@/lib/mailExport";

export type ExportableMessage = {
  id: string;
  sender_email: string;
  recipient_email: string;
  is_encrypted: boolean;
  plain_subject: string | null;
  plain_body: string | null;
  created_at: string;
};

type Props<T extends ExportableMessage> = {
  messages: T[];
  decryptRow: (row: T) => Promise<{ subject: string; body: string } | null>;
  keyBackup?: { publicKeyJwk: string | null; encryptedPrivateKey: unknown } | null;
  className?: string;
  disabled?: boolean;
};

export function ExportMailboxButton<T extends ExportableMessage>({
  messages,
  decryptRow,
  keyBackup,
  className,
  disabled,
}: Props<T>) {
  const [busy, setBusy] = useState(false);

  const handleExport = async () => {
    if (busy) return;
    if (messages.length === 0) {
      toast.info("Non ci sono messaggi da esportare");
      return;
    }
    setBusy(true);
    try {
      const exported: EmlMessage[] = [];
      let failed = 0;

      for (const row of messages) {
        let subject = row.plain_subject ?? "";
        let body = row.plain_body ?? "";
        if (row.is_encrypted) {
          const plain = await decryptRow(row);
          if (!plain) {
            failed += 1;
            continue;
          }
          subject = plain.subject;
          body = plain.body;
        }
        exported.push({
          id: row.id,
          from: row.sender_email,
          to: row.recipient_email,
          subject,
          body,
          date: row.created_at,
          encrypted: row.is_encrypted,
        });
      }

      const backup =
        keyBackup && keyBackup.encryptedPrivateKey
          ? JSON.stringify(
              {
                format: "mailcripty-key-backup/1",
                exportedAt: new Date().toISOString(),
                algorithm: "RSA-OAEP-2048 (+ ML-KEM-768 nelle buste v3) + AES-256-GCM (KDF e parametri indicati in encryptedPrivateKey)",
                publicKeyJwk: keyBackup.publicKeyJwk,
                encryptedPrivateKey: keyBackup.encryptedPrivateKey,
                note: "La chiave privata è cifrata con la tua Master Password. Senza quella password è inutilizzabile.",
              },
              null,
              2,
            )
          : undefined;

      const blob = buildMailboxArchive(exported, backup);
      const stamp = new Date().toISOString().slice(0, 10);
      downloadBlob(blob, `mailcripty-export-${stamp}.zip`);

      toast.success(`Esportati ${exported.length} messaggi in formato .eml`, {
        description:
          failed > 0
            ? `${failed} messaggi non decifrabili con questa chiave sono stati esclusi.`
            : backup
              ? "L'archivio include anche il backup delle chiavi."
              : undefined,
      });
    } catch (e) {
      toast.error("Esportazione non riuscita", {
        description: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      variant="secondary"
      size="sm"
      className={className}
      disabled={disabled || busy}
      onClick={() => void handleExport()}
    >
      {busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
      Esporta posta (.eml)
    </Button>
  );
}
