import { useEffect, useState } from "react";
import { ImageOff, Loader2 } from "lucide-react";
import { decryptAttachmentUrl, type AttachmentRow } from "@/lib/attachments";

type Props = {
  row: AttachmentRow;
  userId: string;
  privateKey: CryptoKey;
};

/** Miniatura decifrata localmente per gli allegati immagine. */
export function AttachmentPreview({ row, userId, privateKey }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    setUrl(null);
    setFailed(false);
    decryptAttachmentUrl(row, userId, privateKey)
      .then((u) => {
        objectUrl = u;
        if (active) setUrl(u);
        else URL.revokeObjectURL(u);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [row, userId, privateKey]);

  if (failed) {
    return (
      <div className="flex size-20 items-center justify-center rounded-md border border-border bg-surface text-muted-foreground">
        <ImageOff className="size-4" />
      </div>
    );
  }

  if (!url) {
    return (
      <div className="flex size-20 items-center justify-center rounded-md border border-border bg-surface text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
      </div>
    );
  }

  return (
    <a href={url} target="_blank" rel="noreferrer" title={`Apri ${row.filename}`}>
      <img
        src={url}
        alt={row.filename}
        loading="lazy"
        className="size-20 rounded-md border border-border object-cover transition-opacity hover:opacity-80"
      />
    </a>
  );
}
