import { isPublicSiteHost } from "@/lib/security-headers";

/**
 * Le chiavi ibride nascono solo dal sito pubblicato: anteprima e sito condividono gli account,
 * e una versione online precedente non saprebbe aprire i messaggi v3.
 */
export const hybridKeysEnabled = (): boolean =>
  typeof window !== "undefined" && isPublicSiteHost(window.location.host);
