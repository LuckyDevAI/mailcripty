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

export function isMailCriptyAddress(address: string): boolean {
  const domain = address.trim().toLowerCase().split("@")[1];
  return domain === "mailcripty.com" || domain === "mailcripty.eu";
}

export function canonicalMailAddress(address: string | null | undefined): string {
  const lower = (address ?? "").trim().toLowerCase();
  const [local, domain] = lower.split("@");
  return isMailCriptyAddress(lower) ? `${(local ?? "").replace(/\./g, "")}@${domain}` : lower;
}

/** Both editions share infrastructure; their email namespaces remain distinct. */
export function initialEditionLanguage(edition: SiteEdition, saved: string | null): string {
  return saved || SITE_EDITIONS[edition].defaultLanguage;
}