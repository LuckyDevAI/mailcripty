// One public site: the single entry point is https://mailcripty.com.
// The european host and the www variants only answer with a permanent redirect,
// while mail service endpoints keep answering on their own host.

const CANONICAL_ORIGIN = "https://mailcripty.com";

/** Hosts whose web traffic canonicalizes to the single public site. */
const REDIRECT_HOSTS = new Set(["mailcripty.eu", "www.mailcripty.eu", "www.mailcripty.com"]);

/**
 * Mail infrastructure endpoints must stay on the host that publishes them:
 * WKD serves @mailcripty.eu keys from the apex, MTA-STS from mta-sts.<domain>.
 */
const SERVICE_HOSTS = new Set(["mailcripty.eu", "mailcripty.com"]);

function resolveHost(url: URL, forwardedHost: string | null): string {
  const hostname = url.hostname.trim().toLowerCase();
  // Production sees the real host; only the dev server needs the forwarded one.
  return hostname === "localhost" ? (forwardedHost ?? hostname).trim().toLowerCase() : hostname;
}

/** Absolute target for a permanent redirect, or null when the request must be served here. */
export function canonicalRedirectTarget(url: URL, forwardedHost: string | null = null): string | null {
  const host = resolveHost(url, forwardedHost);
  if (!REDIRECT_HOSTS.has(host)) return null;
  if (SERVICE_HOSTS.has(host) && url.pathname.startsWith("/.well-known/")) return null;
  return `${CANONICAL_ORIGIN}${url.pathname}${url.search}`;
}
