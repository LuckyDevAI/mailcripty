// Riconoscimento link condiviso: usato dal pannello di lettura (MailBodyText)
// e dai template email verso destinatari esterni.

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
export const LINK_RE = new RegExp(
  `(https?:\\/\\/[^\\s<>()"']+|(?<![\\w.@/-])(?:[\\w-]+\\.)+(?:${TLD})(?::\\d{2,5})?(?:\\/[^\\s<>()"']*)?)`,
  "gi",
);

export type LinkSegment = { text: string; href?: string };

/** Versione corta e leggibile di un link: dominio + inizio percorso, senza parametri. */
export function shortenLink(link: string, max = 40): string {
  const bare = link.replace(/^https?:\/\//i, "").replace(/^www\./i, "");
  const noQuery = (bare.split(/[?#]/)[0] ?? "").replace(/\/$/, "");
  const hasMore = noQuery.length < bare.replace(/\/$/, "").length;
  if (noQuery.length <= max) return hasMore ? `${noQuery}…` : noQuery;
  return `${noQuery.slice(0, max - 1)}…`;
}

/** Divide il testo in parti di solo testo e parti cliccabili. */
export function splitLinks(text: string): LinkSegment[] {
  const segments: LinkSegment[] = [];
  let cursor = 0;

  for (const match of text.matchAll(LINK_RE)) {
    const start = match.index ?? 0;
    if (start > cursor) segments.push({ text: text.slice(cursor, start) });

    let link = match[0];
    // La punteggiatura finale non fa parte dell'indirizzo.
    const trailing = link.match(/[.,;:!?]+$/)?.[0] ?? "";
    if (trailing) link = link.slice(0, -trailing.length);

    const href = unwrapRedirectLink(/^https?:\/\//i.test(link) ? link : `https://${link}`);
    segments.push({ text: href === link || href === `https://${link}` ? link : href, href });
    if (trailing) segments.push({ text: trailing });
    cursor = start + match[0].length;
  }

  if (cursor < text.length) segments.push({ text: text.slice(cursor) });
  return segments;
}

/** Rimuove i redirect di tracciamento Google (google.com/url?q=...) restituendo la destinazione reale. */
export function unwrapRedirectLink(link: string): string {
  try {
    const url = new URL(link);
    if (/(^|\.)google\.[a-z.]+$/i.test(url.hostname) && url.pathname === "/url") {
      const target = url.searchParams.get("q") || url.searchParams.get("url");
      if (target && /^https?:\/\//i.test(target)) return target;
    }
  } catch {
    /* link non valido: invariato */
  }
  return link;
}
