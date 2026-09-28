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

  const segments = splitLinks(compactText);

  return (
    <p className={className}>
      {segments.map((segment, i) =>
        segment.href ? (
          <a
            key={i}
            href={segment.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="break-all font-semibold text-gold underline underline-offset-2 hover:opacity-80"
          >
            {segment.text}
          </a>
        ) : (
          <Fragment key={i}>{segment.text}</Fragment>
        ),
      )}
    </p>
  );
}
