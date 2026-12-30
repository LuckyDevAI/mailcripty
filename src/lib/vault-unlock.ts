import { supabase } from "@/integrations/supabase/client";
import {
  addHybridKey,
  generateRecoveryCode,
  normalizeRecoveryCode,
  unlockPrivateKey,
  upgradeVaultBlob,
  type EncryptedBlob,
} from "@/lib/crypto";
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

const stagedKey = (userId: string) => `mc-recovery-hybrid-${userId}`;

/**
 * Codice di ripristino preparato durante il passaggio alla chiave ibrida ma non ancora mostrato
 * (pagina chiusa o risposta persa). Vale solo se il server ha salvato proprio quella copia.
 */
export function takeStagedRecoveryCode(userId: string, recovery: EncryptedBlob | null | undefined): string | null {
  const raw = window.localStorage.getItem(stagedKey(userId));
  if (!raw) return null;
  window.localStorage.removeItem(stagedKey(userId));
  try {
    const staged = JSON.parse(raw) as { code?: string; data?: string };
    return staged.code && staged.data && staged.data === recovery?.data ? staged.code : null;
  } catch {
    return null;
  }
}

export type HybridUpgrade = {
  publicKeyJwk: string;
  blob: EncryptedBlob;
  recoveryBlob: EncryptedBlob;
  privateKey: CryptoKey;
};

/**
 * Aggiunge ML-KEM a un account solo RSA: chiave pubblica, chiave privata e copia di ripristino
 * cambiano in un'unica scrittura, solo se nessun altro le ha toccate nel frattempo.
 * `null` = rimandato al prossimo sblocco, con le chiavi precedenti ancora valide.
 */
export async function upgradeToHybrid(
  userId: string,
  blob: EncryptedBlob,
  password: string,
): Promise<HybridUpgrade | null> {
  const code = generateRecoveryCode();
  const next = await addHybridKey(blob, password, normalizeRecoveryCode(code));
  // Il codice va conservato prima di salvare: se la pagina si chiude, al rientro viene mostrato.
  window.localStorage.setItem(stagedKey(userId), JSON.stringify({ code, data: next.recoveryBlob.data }));
  const { data, error } = await supabase
    .from("profiles")
    .update({
      public_key_jwk: next.publicKeyJwk,
      encrypted_private_key: next.blob as unknown as never,
      recovery_encrypted_private_key: next.recoveryBlob as unknown as never,
    })
    .eq("id", userId)
    .eq("encrypted_private_key->>data", blob.data)
    .select("id");
  if (data?.length) return next;
  if (!error) return null;
  // Risposta persa: il salvataggio può essere riuscito lo stesso.
  const { data: saved } = await supabase
    .from("profiles").select("encrypted_private_key").eq("id", userId).maybeSingle();
  const stored = saved?.encrypted_private_key as unknown as EncryptedBlob | null | undefined;
  return stored?.data === next.blob.data ? next : null;
}
