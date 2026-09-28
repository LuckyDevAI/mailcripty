import { Fragment } from "react";

// Estensioni che, scritte senza "https://", sono comunque un sito web cliccabile.
const TLD = [
  "com",
  "app",
  "ai",
  "it",
  "eu",
  "org",
  "net",
  "dev",
  "io",
  "co",
  "biz",
  "info",
  "me",
  "tv",
  "store",
  "shop",
  "online",
  "site",
  "tech",
  "xyz",
  "cloud",
  "digital",
  "group",
  "world",
  "live",
  "services",
  "solutions",
  "systems",
  "network",
  "media",
  "studio",
  "agency",
  "company",
  "email",
  "life",
  "link",
  "news",
  "page",
  "press",
  "run",
  "sale",
  "social",
  "software",
  "space",
  "support",
  "team",
  "tools",
  "training",
  "video",
  "website",
  "works",
].join("|");

// Link completi (https://...) oppure indirizzi scritti a secco, es. mailcripty.com
const LINK_RE = new RegExp(
  `(https?:\\/\\/[^\\s<>()"']+|(?<![\\w.@/-])(?:[\\w-]+\\.)+(?:${TLD})(?::\\d{2,5})?(?:\\/[^\\s<>()"']*)?)`,
  "gi",
);

type Segment = { text: string; href?: string };

/** Divide il testo in parti di solo testo e parti cliccabili. */
function splitLinks(text: string): Segment[] {
  const segments: Segment[] = [];
  let cursor = 0;

  for (const match of text.matchAll(LINK_RE)) {
    const start = match.index ?? 0;
    if (start > cursor) segments.push({ text: text.slice(cursor, start) });

    let link = match[0];
    // La punteggiatura finale non fa parte dell'indirizzo.
    const trailing = link.match(/[.,;:!?]+$/)?.[0] ?? "";
    if (trailing) link = link.slice(0, -trailing.length);

    const href = /^https?:\/\//i.test(link) ? link : `https://${link}`;
    segments.push({ text: link, href });
    if (trailing) segments.push({ text: trailing });
    cursor = start + match[0].length;
  }

  if (cursor < text.length) segments.push({ text: text.slice(cursor) });
  return segments;
}

/** Mostra il testo dell'email rendendo cliccabili i link. */
export function MailBodyText({ text, className }: { text: string; className?: string }) {
  // Alcuni mittenti inseriscono decine di righe vuote tra i paragrafi.
  // Riducile solo nella lettura, senza modificare il messaggio originale.
  const compactText = text
    .replace(/\r\n?/g, "\n")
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
        className="break-all font-semibold text-primary underline decoration-2 underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        {segment.text}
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
