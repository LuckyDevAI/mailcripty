import { Fragment } from "react";
import { shortenLink, splitLinks } from "@/lib/mail-links";
import { stripInvisibleMailChars } from "@/lib/mail-content";


/** Mostra il testo dell'email rendendo cliccabili i link. */
export function MailBodyText({ text, className }: { text: string; className?: string }) {
  // Alcuni mittenti inseriscono decine di righe vuote tra i paragrafi.
  // Riducile solo nella lettura, senza modificare il messaggio originale.
  const compactText = stripInvisibleMailChars(text)
    .replace(/\r\n?/g, "\n")
    .replace(/[ \u00a0]{2,}/g, " ")
    .replace(/^[\t \u00a0]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n");

  // Le email HTML convertite in testo conservano il pulsante come "Etichetta: URL".
  // Rendilo nuovamente un comando visibile senza mai eseguire HTML del mittente.
  const ctaLine = /^([^\n:]{2,70}): (https?:\/\/[^\s<>"']+)$/i;
  const lines = compactText.split('\n');

  const renderSegments = (value: string, prefix: string) => splitLinks(value).map((segment, i) =>
    segment.href ? (
      <a
        key={`${prefix}-${i}`}
        href={segment.href}
        target="_blank"
        rel="noopener noreferrer nofollow"
        title={segment.href}
        className="break-all font-semibold text-primary underline decoration-2 underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        {shortenLink(segment.text)}
      </a>
    ) : (
      <Fragment key={`${prefix}-${i}`}>{segment.text}</Fragment>
    ),
  );

  return (
    <p className={className}>
      {lines.map((line, index) => {
        const cta = line.trim().match(ctaLine);
        return (
          <Fragment key={index}>
            {index > 0 && '\n'}
            {cta ? (
              <a
                href={cta[2]}
                target="_blank"
                rel="noopener noreferrer nofollow"
                title={cta[2]}
                className="my-1 inline-flex max-w-full items-center gap-2 break-all rounded-md border border-primary bg-primary px-3 py-2 font-semibold text-primary-foreground underline decoration-current underline-offset-2 hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-ring"
              >
                {cta[1]} <span aria-hidden="true">↗</span>
              </a>
            ) : renderSegments(line, String(index))}
          </Fragment>
        );
      })}
    </p>
  );
}
