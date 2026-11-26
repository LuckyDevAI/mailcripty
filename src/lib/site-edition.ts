export type SiteEdition = "international" | "european";

export const SITE_EDITIONS = {
  international: { domain: "mailcripty.com", origin: "https://mailcripty.com", mailDomain: "@mailcripty.com", defaultLanguage: "en" },
  european: { domain: "mailcripty.eu", origin: "https://mailcripty.eu", mailDomain: "@mailcripty.eu", defaultLanguage: "it" },
} as const;

export const MAIL_DOMAINS = ["@mailcripty.com", "@mailcripty.eu"] as const;

export function editionFromHost(host: string): SiteEdition {
  const hostname = host.trim().toLowerCase().split(":")[0];
  return hostname === "mailcripty.eu" || hostname === "www.mailcripty.eu" ? "european" : "international";
}

/** Production must use the request origin, not a caller-controlled proxy header. */
export function editionFromRequestHost(hostname: string, forwardedHost: string | null): SiteEdition {
  return editionFromHost(hostname === "localhost" ? forwardedHost ?? hostname : hostname);
}

/** A new edition does not authorize a new checkout origin. */
export function isCheckoutOrigin(origin: string): boolean {
  return origin === SITE_EDITIONS.international.origin;
}

export function isMailCriptyAddress(address: string): boolean {
  const domain = address.trim().toLowerCase().split("@")[1];
  return domain === "mailcripty.com" || domain === "mailcripty.eu";
}

export function canonicalMailAddress(address: string | null | undefined): string {
  const lower = (address ?? "").trim().toLowerCase();
  const [local] = lower.split("@");
  return isMailCriptyAddress(lower) ? `${(local ?? "").replace(/\./g, "")}@mailcripty.com` : lower;
}

/** One stored identity exposes both public domains without using another alias slot. */
export function twinMailAddresses(address: string): string[] {
  const lower = address.trim().toLowerCase();
  const local = lower.split("@")[0];
  return isMailCriptyAddress(lower) && local
    ? [`${local}@mailcripty.com`, `${local}@mailcripty.eu`]
    : [lower];
}

/** Both editions share infrastructure and public email identities. */
export function initialEditionLanguage(edition: SiteEdition, saved: string | null): string {
  return saved || SITE_EDITIONS[edition].defaultLanguage;
}
/** Every new account is born @mailcripty.com; @mailcripty.eu is only added later as an alias. */
export const SIGNUP_MAIL_DOMAIN = "@mailcripty.com";
