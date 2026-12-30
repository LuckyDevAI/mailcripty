import { supabase } from "@/integrations/supabase/client";
import { unlockPrivateKey, upgradeVaultBlob, type EncryptedBlob } from "@/lib/crypto";
import { proveVaultUnlock } from "@/lib/vault-proof";

const migrating = new Set<string>();

/**
 * Riscrive in Argon2id la chiave cifrata dell'account. Sostituisce solo il blob che ha
 * appena aperto: se nel frattempo la Master Password è cambiata altrove, non tocca nulla.
 */
async function migrateVault(
  userId: string,
  blob: EncryptedBlob,
  password: string,
): Promise<EncryptedBlob | null> {
  if (migrating.has(blob.data)) return null;
  migrating.add(blob.data);
  try {
    const upgraded = await upgradeVaultBlob(blob, password);
    const { data, error } = await supabase
      .from("profiles")
      .update({ encrypted_private_key: upgraded as unknown as never })
      .eq("id", userId)
      .eq("encrypted_private_key->>data", blob.data)
      .select("id");
    return error || !data?.length ? null : upgraded;
  } finally {
    migrating.delete(blob.data);
  }
}

/** Sblocca la cassetta e, in background, porta la protezione al formato corrente. */
export async function unlockVaultKey(
  userId: string,
  blob: EncryptedBlob,
  password: string,
  onUpgraded?: (blob: EncryptedBlob) => void,
): Promise<CryptoKey> {
  const { privateKey, needsUpgrade } = await unlockPrivateKey(blob, password);
  if (needsUpgrade) {
    void migrateVault(userId, blob, password)
      .then((upgraded) => {
        if (upgraded) onUpgraded?.(upgraded);
      })
      .catch(() => {
        /* il blob precedente resta valido: si riprova al prossimo sblocco */
      });
  }
  await proveVaultUnlock(privateKey);
  return privateKey;
}
