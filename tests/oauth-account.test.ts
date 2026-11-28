import { describe, expect, it } from "vitest";
import {
  COMPLETE_ACCOUNT_PATH,
  appleRevokeUrl,
  destinationAfterOAuth,
  destinationForExistingSession,
  oauthRedirectUri,
} from "../src/lib/oauth-account";

describe("ritorno dell’accesso OAuth", () => {
  it("porta le sessioni esistenti alla posta senza imporre un indirizzo @mailcripty.com", () => {
    expect(destinationForExistingSession(false)).toBe("/mailcripty");
  });

  it("mantiene la verifica in due passaggi prima della posta per le sessioni esistenti", () => {
    expect(destinationForExistingSession(true)).toBe("/verifica-2fa");
  });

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
