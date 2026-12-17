import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { encryptMessage } from "@/lib/crypto";

type Props = {
  userId: string | null;
  email: string;
  publicKeyJwk: string | null;
};

function parseEml(raw: string) {
  const idx = raw.search(/\r?\n\r?\n/);
  const head = idx >= 0 ? raw.slice(0, idx) : raw;
  const body = idx >= 0 ? raw.slice(idx).trim() : "";
  const unfolded = head.replace(/\r?\n[ \t]+/g, " ");
  const get = (name: string) =>
    unfolded.match(new RegExp(`^${name}:\\s*(.*)$`, "im"))?.[1]?.trim() ?? "";
  return { from: get("From"), subject: get("Subject") || "(senza oggetto)", date: get("Date"), body };
}

/** Importa file EML cifrandoli sul dispositivo prima del salvataggio. */
export function ImportMailboxButton({ userId, email, publicKeyJwk }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    if (!userId || !publicKeyJwk) {
      toast.error("Chiavi non disponibili: apri prima la Cassetta Postale una volta.");
      return;
    }
    setBusy(true);
    let imported = 0;
    try {
      for (const file of Array.from(files)) {
        const message = parseEml(await file.text());
        const encrypted = await encryptMessage(
          JSON.stringify({ subject: message.subject, body: message.body }),
          publicKeyJwk,
        );
        const createdAt =
          message.date && !Number.isNaN(Date.parse(message.date))
            ? new Date(message.date).toISOString()
            : undefined;
        const { error } = await supabase.from("messages").insert({
          sender_id: userId,
          recipient_id: userId,
          sender_email: message.from || email,
          recipient_email: email,
          iv: encrypted.iv,
          ciphertext: encrypted.ciphertext,
          encrypted_aes_key: encrypted.encryptedAesKey,
          key_id: encrypted.keyId ?? null,
          status: "sent",
          ...(createdAt ? { created_at: createdAt } : {}),
        } as never);
        if (!error) imported += 1;
      }
      toast.success(`Importati ${imported} messaggi su ${files.length}, cifrati con le tue chiavi.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Importazione non riuscita");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".eml,message/rfc822"
        multiple
        className="hidden"
        onChange={(event) => void onFiles(event.target.files)}
      />
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
      >
        <Upload className="size-4" /> {busy ? "Importazione…" : "Importa email (.eml)"}
      </Button>
    </>
  );
}