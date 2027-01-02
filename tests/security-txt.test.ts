import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalRedirectTarget } from "../src/lib/site-edition-redirect";

const text = readFileSync(new URL("../public/.well-known/security.txt", import.meta.url), "utf8");

describe("Public security contact", () => {
  it("publishes the owner's approved vulnerability contact and supported languages", () => {
    expect(text).toContain("Contact: mailto:security@mailcripty.com\n");
    expect(text).toContain("Preferred-Languages: en, it\n");
  });

  it("identifies all three public editions without redirecting the security path", () => {
    for (const domain of ["mailcripty.com", "mailcripty.eu", "mailcripty.app"]) {
      const url = `https://${domain}/.well-known/security.txt`;
      expect(text).toContain(`Canonical: ${url}\n`);
      expect(canonicalRedirectTarget(new URL(url))).toBeNull();
    }
  });

  it("has an explicit expiry within a year of publication", () => {
    const expiry = text.match(/^Expires: (.+)$/m)?.[1];
    expect(expiry).toBe("2028-01-01T00:00:00Z");
    const published = Date.parse("2027-01-02T00:00:00Z");
    expect(Date.parse(expiry ?? "") - published).toBeGreaterThan(0);
    expect(Date.parse(expiry ?? "") - published).toBeLessThan(365 * 24 * 60 * 60 * 1000);
  });
});