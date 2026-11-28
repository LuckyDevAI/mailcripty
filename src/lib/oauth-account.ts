export const COMPLETE_ACCOUNT_PATH = "/completa-account";

export function oauthRedirectUri(origin: string): string {
  return `${new URL(origin).origin}${COMPLETE_ACCOUNT_PATH}`;
}

export function destinationAfterOAuth(
  mfaRequired: boolean,
): "/verifica-2fa" | typeof COMPLETE_ACCOUNT_PATH {
  return mfaRequired ? "/verifica-2fa" : COMPLETE_ACCOUNT_PATH;
}

export function appleRevokeUrl(origin: string): string {
  const url = new URL("/~oauth/apple/revoke", origin);
  url.searchParams.set("redirect_uri", new URL(origin).origin);
  return url.toString();
}
