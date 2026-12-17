import { decryptPrivateKey, type EncryptedBlob } from "@/lib/crypto";

/** Verify locally and discard the key: this must never unlock or persist a vault session. */
export async function verifyDataRegionPassword(blob: unknown, password: string): Promise<void> {
  if (!password || !blob || typeof blob !== "object" ||
      !("salt" in blob) || typeof blob.salt !== "string" ||
      !("iv" in blob) || typeof blob.iv !== "string" ||
      !("data" in blob) || typeof blob.data !== "string") {
    throw new Error("Missing encrypted key or password");
  }
  // Il blob va passato intero: versione e parametri KDF fanno parte della verifica.
  await decryptPrivateKey(blob as EncryptedBlob, password);
}