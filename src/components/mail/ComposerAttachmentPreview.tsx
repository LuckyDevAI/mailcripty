import { useEffect, useState } from "react";
import { Download, ExternalLink, File, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/attachments";
import { attachmentPreviewKind } from "@/lib/compose-attachment-preview";

/** A local-only preview: no upload, HTML rendering, or change to encrypted delivery. */
export function ComposerAttachmentPreview({ file }: { file: File }) {
  const [url, setUrl] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const kind = attachmentPreviewKind(file.type);

  useEffect(() => {
    const localUrl = URL.createObjectURL(file);
    setUrl(localUrl);
    return () => URL.revokeObjectURL(localUrl);
  }, [file]);

  if (!url) return null;

  if (kind === "image" && !imageFailed) {
    return (
      <figure className="min-w-0 px-3 pb-3" aria-label={`Anteprima allegato ${file.name}`}>
        <Button asChild variant="ghost" className="h-auto max-w-full justify-start rounded-none border-0 bg-transparent p-0 hover:bg-transparent">
          <a href={url} target="_blank" rel="noopener noreferrer" title={`Apri ${file.name}`}>
            <img
              src={url}
              alt={file.name}
              className="block max-h-[180px] max-w-full rounded-md object-contain"
              onError={() => setImageFailed(true)}
            />
          </a>
        </Button>
        <figcaption className="mt-1 flex min-w-0 items-baseline gap-2 text-xs text-muted-foreground">
          <span className="min-w-0 truncate">{file.name}</span>
          <span className="shrink-0">{formatBytes(file.size)}</span>
        </figcaption>
      </figure>
    );
  }

  const isPdf = kind === "pdf";
  const Icon = isPdf ? FileText : File;
  return (
    <div className="flex min-w-0 items-center gap-3 px-3 pb-3" role="group" aria-label={`Anteprima allegato ${file.name}`}>
      <Icon className="size-7 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm">{file.name}</p>
        <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
      </div>
      <Button asChild variant="ghost" size="icon" className="shrink-0" title={isPdf ? "Apri allegato" : "Scarica allegato"}>
        <a
          href={url}
          target={isPdf ? "_blank" : undefined}
          rel={isPdf ? "noopener noreferrer" : undefined}
          download={isPdf ? undefined : file.name}
          aria-label={`${isPdf ? "Apri" : "Scarica"} allegato ${file.name}`}
        >
          {isPdf ? <ExternalLink /> : <Download />}
        </a>
      </Button>
    </div>
  );
}