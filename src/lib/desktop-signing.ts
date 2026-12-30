import keys from "../../electron/update-keys.json";

/** Le stesse chiavi pubbliche fissate nell'app desktop: una sola fonte per app, feed e pannello. */
export const UPDATE_KEYS: { release: string[]; approval: string[] } = keys;
export const doubleSignatureActive = UPDATE_KEYS.approval.length > 0;

export const updatePayload = (version: string, platform: string, sha256: string): string =>
  `${version}|${platform}|${sha256}`;

const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

async function signedBy(role: string[], payload: string, signature: string): Promise<boolean> {
  for (const spki of role) {
    try {
      const key = await crypto.subtle.importKey("spki", bytes(spki), { name: "Ed25519" }, false, ["verify"]);
      if (await crypto.subtle.verify("Ed25519", key, bytes(signature), new TextEncoder().encode(payload))) return true;
    } catch {
      /* firma o chiave non valida */
    }
  }
  return false;
}

/** Firme mancanti o non valide di un pacchetto: elenco vuoto = pubblicabile. */
export async function invalidSignatures(
  payload: string,
  signature: string,
  secondSignature: string,
  keySet: { release: string[]; approval: string[] } = UPDATE_KEYS,
): Promise<("release" | "approval")[]> {
  const out: ("release" | "approval")[] = [];
  if (!(await signedBy(keySet.release, payload, signature))) out.push("release");
  if (keySet.approval.length && !(await signedBy(keySet.approval, payload, secondSignature))) out.push("approval");
  return out;
}
