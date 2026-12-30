import { supabase } from "@/integrations/supabase/client";
import {
  encryptMessage,
  exportKey,
  generateHybridKeyPair,
  generateKeyPair,
  linkedKeyCount,
  linkSharedKey,
  messageEnvelope,
} from "@/lib/crypto";
import { mlKemKeyOf } from "@/lib/hybrid-kem";
import { getSharedAliasKeyWork, saveSharedAliasKey } from "@/lib/shared-aliases.functions";

const RELOAD_MS = 15_000;
const loads = new WeakMap<CryptoKey, { at: number; done: Promise<void> }>();

async function loadSharedKeys(personalKey: CryptoKey): Promise<void> {
  const { data, error } = await supabase
    .from("shared_alias_key_wraps")
    .select("iv, ciphertext, encrypted_aes_key, member_key_id");
  if (error) return;
  for (const row of data) {
    // Una copia fatta per una chiave personale precedente non si apre: le altre restano valide.
    await linkSharedKey(
      messageEnvelope(row.iv, row.ciphertext, row.encrypted_aes_key, row.member_key_id),
      personalKey,
    ).catch(() => undefined);
  }
}

/** Esegue una lettura cifrata; se fallisce carica le chiavi degli alias condivisi e riprova. */
export async function withSharedKeys<T>(personalKey: CryptoKey, read: () => Promise<T>): Promise<T> {
  const before = linkedKeyCount(personalKey);
  try {
    return await read();
  } catch (error) {
    let load = loads.get(personalKey);
    if (!load || Date.now() - load.at > RELOAD_MS) {
      load = { at: Date.now(), done: loadSharedKeys(personalKey) };
      loads.set(personalKey, load);
    }
    await load.done;
    if (linkedKeyCount(personalKey) === before) throw error;
    return read();
  }
}

/** Chiave ibrida solo se ogni partecipante ha già la propria: gli altri non saprebbero usarla. */
async function newAliasKey(members: { public_key_jwk: string }[]) {
  if (members.every((m) => mlKemKeyOf(m.public_key_jwk))) return generateHybridKeyPair();
  const pair = await generateKeyPair();
  return { publicKeyJwk: await exportKey(pair.publicKey), privateJwk: await exportKey(pair.privateKey) };
}

/**
 * Il titolare crea nel proprio browser una nuova chiave per gli alias la cui condivisione è
 * cambiata. Al server arrivano solo la chiave pubblica e una copia cifrata per ogni partecipante.
 */
export async function ensureSharedAliasKeys(): Promise<void> {
  const { aliases } = await getSharedAliasKeyWork();
  for (const { aliasId, members } of aliases) {
    const { publicKeyJwk, privateJwk } = await newAliasKey(members);
    await saveSharedAliasKey({
      data: {
        aliasId,
        publicKeyJwk,
        wraps: await Promise.all(
          members.map(async (m) => ({ userId: m.id, blob: await encryptMessage(privateJwk, m.public_key_jwk) })),
        ),
      },
    });
  }
}
