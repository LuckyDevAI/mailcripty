import keys from "../../electron/update-keys.json";

/**
 * Un ruolo = un elenco di chiavi pubbliche (SPKI base64). I ruoli Pq sono ML-DSA-87, gli altri Ed25519.
 * Le regole di verifica devono restare uguali a quelle dell'app: electron/update-signatures.cjs.
 */
export const SIGNATURE_ROLES = ["release", "approval", "releasePq", "approvalPq"] as const;
export type SignatureRole = (typeof SIGNATURE_ROLES)[number];
export type UpdateKeys = Record<SignatureRole, string[]>;

/** Le stesse chiavi pubbliche fissate nell'app desktop: una sola fonte per app, feed e pannello. */
export const UPDATE_KEYS: UpdateKeys = keys;
export const doubleSignatureActive = UPDATE_KEYS.approval.length > 0;
export const postQuantumActive = UPDATE_KEYS.releasePq.length > 0 && UPDATE_KEYS.approvalPq.length > 0;

/** La firma di rilascio serve sempre; gli altri ruoli da quando hanno una chiave. */
export const requiredRoles = (keySet: UpdateKeys = UPDATE_KEYS): SignatureRole[] =>
  SIGNATURE_ROLES.filter((role) => role === "release" || keySet[role].length > 0);

/** Contesto FIPS 204: una firma fatta per altri scopi con la stessa chiave non vale qui. */
export const PQ_CONTEXT = "mailcripty-desktop-update";
const PQ_SPKI_PREFIX_HEX = "30820a32300b060960864801650304031303820a2100";
const PQ_PREFIX_BYTES = PQ_SPKI_PREFIX_HEX.length / 2;

export const updatePayload = (version: string, platform: string, sha256: string): string =>
  `${version}|${platform}|${sha256}`;

const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const hex = (value: Uint8Array) => Array.from(value, (b) => b.toString(16).padStart(2, "0")).join("");

async function verifyEd25519(spki: string, payload: string, signature: string): Promise<boolean> {
  const key = await crypto.subtle.importKey("spki", bytes(spki), { name: "Ed25519" }, false, ["verify"]);
  return crypto.subtle.verify("Ed25519", key, bytes(signature), new TextEncoder().encode(payload));
}

async function verifyMlDsa(spki: string, payload: string, signature: string): Promise<boolean> {
  const { ml_dsa87 } = await import("@noble/post-quantum/ml-dsa.js");
  const der = bytes(spki);
  const sig = bytes(signature);
  if (sig.length !== ml_dsa87.lengths.signature) return false;
  if (hex(der.subarray(0, PQ_PREFIX_BYTES)) !== PQ_SPKI_PREFIX_HEX) return false;
  return ml_dsa87.verify(sig, new TextEncoder().encode(payload), der.slice(PQ_PREFIX_BYTES), {
    context: new TextEncoder().encode(PQ_CONTEXT),
  });
}

/** Firme mancanti o non valide di un pacchetto: elenco vuoto = pubblicabile. */
export async function invalidSignatures(
  payload: string,
  signatures: Partial<Record<SignatureRole, string>>,
  keySet: UpdateKeys = UPDATE_KEYS,
): Promise<SignatureRole[]> {
  const out: SignatureRole[] = [];
  for (const role of requiredRoles(keySet)) {
    const verify = role.endsWith("Pq") ? verifyMlDsa : verifyEd25519;
    const signature = signatures[role];
    let valid = false;
    for (const spki of signature ? keySet[role] : []) {
      // Una chiave o una firma illeggibile conta come non valida.
      if (await verify(spki, payload, signature ?? "").catch(() => false)) valid = true;
    }
    if (!valid) out.push(role);
  }
  return out;
}
