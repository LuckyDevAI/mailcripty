import { describe, expect, it } from "vitest";
import { canonicalRedirectTarget } from "@/lib/site-edition-redirect";

const url = (href: string) => new URL(href);

describe("canonical web redirect", () => {
  it("sends the european site to the single public site", () => {
    expect(canonicalRedirectTarget(url("https://mailcripty.eu/"))).toBe("https://mailcripty.com/");
    expect(canonicalRedirectTarget(url("https://www.mailcripty.eu/dashboard?tab=mail"))).toBe(
      "https://mailcripty.com/dashboard?tab=mail",
    );
    expect(canonicalRedirectTarget(url("https://mailcripty.eu/interoperabilita"))).toBe(
      "https://mailcripty.com/interoperabilita",
    );
  });

  it("sends www to the bare international host", () => {
    expect(canonicalRedirectTarget(url("https://www.mailcripty.com/login"))).toBe("https://mailcripty.com/login");
  });

  it("leaves the public site, the preview hosts and localhost alone", () => {
    expect(canonicalRedirectTarget(url("https://mailcripty.com/"))).toBeNull();
    expect(canonicalRedirectTarget(url("https://mailcripty.lovable.app/"))).toBeNull();
    expect(canonicalRedirectTarget(url("https://id-preview--abc.lovable.app/"))).toBeNull();
    expect(canonicalRedirectTarget(url("http://localhost:8080/"))).toBeNull();
    expect(canonicalRedirectTarget(url("https://mailcripty.app/"))).toBeNull();
  });

  it("keeps mail service endpoints on the host that publishes them", () => {
    expect(
      canonicalRedirectTarget(url("https://mailcripty.eu/.well-known/openpgpkey/hu/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa")),
    ).toBeNull();
    expect(canonicalRedirectTarget(url("https://mailcripty.eu/.well-known/openpgpkey/policy"))).toBeNull();
    expect(canonicalRedirectTarget(url("https://mta-sts.mailcripty.eu/.well-known/mta-sts.txt"))).toBeNull();
    expect(
      canonicalRedirectTarget(url("https://openpgpkey.mailcripty.eu/.well-known/openpgpkey/mailcripty.eu/policy")),
    ).toBeNull();
  });

  it("reads the forwarded host only on localhost, never in production", () => {
    expect(canonicalRedirectTarget(url("http://localhost:8080/"), "mailcripty.eu")).toBe("https://mailcripty.com/");
    expect(canonicalRedirectTarget(url("https://mailcripty.com/"), "mailcripty.eu")).toBeNull();
  });
});
