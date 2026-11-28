import { describe, expect, it } from "vitest";
import {
  COMPLETE_ACCOUNT_PATH,
  appleRevokeUrl,
  destinationAfterOAuth,
  oauthRedirectUri,
} from "../src/lib/oauth-account";

describe("ritorno dell’accesso OAuth", () => {
  it("usa sempre la pagina pubblica di completamento sullo stesso dominio", () => {
    expect(oauthRedirectUri("https://mailcripty.com/piani?x=1")).toBe(
      "https://mailcripty.com/completa-account",
    );
    expect(COMPLETE_ACCOUNT_PATH).toBe("/completa-account");
  });

  it("non apre la casella prima della verifica in due passaggi", () => {
    expect(destinationAfterOAuth(true)).toBe("/verifica-2fa");
    expect(destinationAfterOAuth(false)).toBe("/completa-account");
  });

  it("collega la revoca Apple allo stesso dominio pubblico dell’app", () => {
    expect(appleRevokeUrl("https://mailcripty.com/piani")).toBe(
      "https://mailcripty.com/~oauth/apple/revoke?redirect_uri=https%3A%2F%2Fmailcripty.com",
    );
  });
});
