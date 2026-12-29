/**
 * MAILCRIPTY — primitive crittografiche end-to-end (Web Crypto API).
 * Tutto gira nel browser: il server vede solo blob cifrati.
 *
 * Master Password: Argon2id (64 MiB, 3 passate, hash-wasm) in un Web Worker.
 * I blob precedenti (PBKDF2 250.000 senza versione, PBKDF2 v2) restano leggibili
 * e vengono riscritti in Argon2id al primo sblocco riuscito.
 */

export type EncryptedBlob = {
  v?: 2 | 3;
  kdf?: "PBKDF2-SHA256" | "ARGON2ID";
  iter?: number; // PBKDF2 (v2)
  m?: number; // Argon2id: memoria in KiB (v3)
  t?: number; // Argon2id: passate
  p?: number; // Argon2id: parallelismo
  salt: string;
  iv: string;
  data: string;
};

export type EncryptedMessage = {
  v?: 2;
  keyId?: string;
  iv: string;
  ciphertext: string;
  encryptedAesKey: string;
};

export const LEGACY_PBKDF2_ITERATIONS = 250_000;
export const PBKDF2_ITERATIONS = 600_000;
const PBKDF2_MAX = 5_000_000;
export const ARGON2_PARAMS = { m: 65_536, t: 3, p: 1 } as const; // 64 MiB, 3 passate
const ARGON2_MIN_M = 19_456; // minimo OWASP (19 MiB)
const ARGON2_MAX_M = 262_144; // 256 MiB: limite anti-DoS
const ARGON2_MAX_T = 10;

type Argon2Kdf = { kdf: "ARGON2ID"; m: number; t: number; p: number };
type Kdf = { kdf: "PBKDF2-SHA256"; iter: number } | Argon2Kdf;

const currentKdf = (): Kdf => ({ kdf: "ARGON2ID", ...ARGON2_PARAMS });
const kdfVersion = (k: Kdf): 2 | 3 => (k.kdf === "ARGON2ID" ? 3 : 2);
const kdfTag = (k: Kdf): string =>
  k.kdf === "ARGON2ID" ? `${k.kdf}/m${k.m}/t${k.t}/p${k.p}` : `${k.kdf}/${k.iter}`;
const kdfFields = (k: Kdf) =>
  k.kdf === "ARGON2ID" ? { kdf: k.kdf, m: k.m, t: k.t, p: k.p } : { kdf: k.kdf, iter: k.iter };
const isCurrent = (k: Kdf): boolean =>
  k.kdf === "ARGON2ID" && k.m >= ARGON2_PARAMS.m && k.t >= ARGON2_PARAMS.t;

const inRange = (x: unknown, lo: number, hi: number): x is number =>
  typeof x === "number" && Number.isInteger(x) && x >= lo && x <= hi;

/** Legge e VALIDA i parametri KDF di un blob: i valori arrivano dal server, non ci si fida. */
function kdfOf(blob: EncryptedBlob): Kdf {
  if (blob.v === undefined && blob.kdf === undefined) {
    return { kdf: "PBKDF2-SHA256", iter: LEGACY_PBKDF2_ITERATIONS };
  }
  if (blob.v === 2 && blob.kdf === "PBKDF2-SHA256" && inRange(blob.iter, PBKDF2_ITERATIONS, PBKDF2_MAX)) {
    return { kdf: "PBKDF2-SHA256", iter: blob.iter };
  }
  if (
    blob.v === 3 &&
    blob.kdf === "ARGON2ID" &&
    inRange(blob.m, ARGON2_MIN_M, ARGON2_MAX_M) &&
    inRange(blob.t, 2, ARGON2_MAX_T) &&
    inRange(blob.p, 1, 4)
  ) {
    return { kdf: "ARGON2ID", m: blob.m, t: blob.t, p: blob.p };
  }
  throw new Error("Parametri KDF non validi");
}

/** Argon2id nel Web Worker dedicato; `null` se il worker non è utilizzabile. */
function argon2InWorker(password: string, salt: Uint8Array, k: Argon2Kdf): Promise<Uint8Array | null> {
  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("./kdf.worker.ts", import.meta.url), { type: "module" });
    } catch {
      resolve(null);
      return;
    }
    const done = (value: Uint8Array | null) => {
      worker.terminate(); // libera subito i 64 MiB
      resolve(value);
    };
    worker.onmessage = (event: MessageEvent<{ hash?: Uint8Array }>) =>
      done(event.data.hash instanceof Uint8Array ? event.data.hash : null);
    worker.onerror = () => done(null);
    worker.postMessage({ password, salt, m: k.m, t: k.t, p: k.p });
  });
}

async function argon2Raw(password: string, salt: Uint8Array, k: Argon2Kdf): Promise<Uint8Array> {
  if (typeof Worker !== "undefined") {
    const fromWorker = await argon2InWorker(password, salt, k);
    if (fromWorker) return fromWorker;
  }
  // Senza worker (test, contesti limitati) il calcolo avviene nel thread corrente.
  const { argon2id } = await import("hash-wasm");
  return argon2id({
    password,
    salt,
    parallelism: k.p,
    iterations: k.t,
    memorySize: k.m,
    hashLength: 32,
    outputType: "binary",
  });
}

const buf2b64 = (buf: ArrayBuffer | Uint8Array): string => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]!);
  return btoa(binary);
};

const toArrayBuffer = (u: Uint8Array): ArrayBuffer => {
  const out = new ArrayBuffer(u.byteLength);
  new Uint8Array(out).set(u);
  return out;
};

const b642buf = (b64: string): ArrayBuffer =>
  toArrayBuffer(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));

const b64url2bytes = (s: string): Uint8Array => {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
};

const str2buf = (str: string): ArrayBuffer => toArrayBuffer(new TextEncoder().encode(str));
const buf2str = (buf: ArrayBuffer): string => new TextDecoder().decode(buf);
const toHex = (buf: ArrayBuffer): string =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

const subtle = () => {
  if (typeof window === "undefined" || !window.crypto?.subtle) {
    throw new Error("Crittografia non disponibile in questo contesto");
  }
  return window.crypto.subtle;
};

export async function generateKeyPair(): Promise<CryptoKeyPair> {
  return subtle().generateKey(
    {
      name: "RSA-OAEP",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["encrypt", "decrypt"],
  ) as Promise<CryptoKeyPair>;
}

export async function exportKey(key: CryptoKey): Promise<string> {
  return JSON.stringify(await subtle().exportKey("jwk", key));
}

/** Valida una chiave pubblica RSA ricevuta dal server (RSA, e=65537, 2048–4096 bit, dispari). */
export function parsePublicJwk(jwkStr: string): { kty: "RSA"; n: string; e: string } {
  let jwk: JsonWebKey;
  try {
    jwk = JSON.parse(jwkStr) as JsonWebKey;
  } catch {
    throw new Error("Chiave pubblica non valida");
  }
  if (!jwk || jwk.kty !== "RSA" || typeof jwk.n !== "string" || typeof jwk.e !== "string") {
    throw new Error("Chiave pubblica non valida: tipo non supportato");
  }
  if (jwk.d || jwk.p || jwk.q || jwk.dp || jwk.dq || jwk.qi) {
    throw new Error("Chiave pubblica non valida: contiene materiale privato");
  }
  if (jwk.e !== "AQAB") throw new Error("Chiave pubblica non valida: esponente non ammesso");
  let n: Uint8Array;
  try {
    n = b64url2bytes(jwk.n);
  } catch {
    throw new Error("Chiave pubblica non valida: modulo illeggibile");
  }
  let i = 0;
  while (i < n.length && n[i] === 0) i += 1;
  if (i >= n.length) throw new Error("Chiave pubblica non valida: modulo vuoto");
  const bits = (n.length - i - 1) * 8 + (32 - Math.clz32(n[i]!));
  if (bits < 2048 || bits > 4096) {
    throw new Error(`Chiave pubblica non valida: modulo di ${bits} bit non ammesso`);
  }
  if ((n[n.length - 1]! & 1) === 0) throw new Error("Chiave pubblica non valida: modulo pari");
  return { kty: "RSA", n: jwk.n, e: jwk.e };
}

export async function importPublicKey(jwkStr: string): Promise<CryptoKey> {
  const jwk = parsePublicJwk(jwkStr);
  return subtle().importKey("jwk", jwk, { name: "RSA-OAEP", hash: "SHA-256" }, true, ["encrypt"]);
}

/** Chiave privata di sessione NON esportabile: uno script nella pagina non può copiarla. */
export async function importPrivateKey(jwkStr: string): Promise<CryptoKey> {
  const { key_ops: _ops, ext: _ext, ...jwk } = JSON.parse(jwkStr) as JsonWebKey;
  return subtle().importKey("jwk", jwk, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["decrypt"]);
}

/** keyId = SHA-256 del JWK canonico (RFC 7638), 256 bit in esadecimale. */
export async function keyId(publicKeyJwk: string): Promise<string> {
  const { e, n } = parsePublicJwk(publicKeyJwk);
  const canonical = JSON.stringify({ e, kty: "RSA", n });
  return toHex(await subtle().digest("SHA-256", str2buf(canonical)));
}

/** Impronta per il confronto tra utenti: primi 128 bit in 8 gruppi di 4. */
export async function fingerprint(publicKeyJwk: string): Promise<string> {
  const id = await keyId(publicKeyJwk);
  return id.slice(0, 32).toUpperCase().match(/.{4}/g)!.join(" ");
}

/* ---------- Chiave privata protetta dalla Master Password ---------- */

async function deriveWrappingKey(password: string, salt: ArrayBuffer, k: Kdf): Promise<CryptoKey> {
  if (k.kdf === "ARGON2ID") {
    const raw = await argon2Raw(password, new Uint8Array(salt), k);
    return subtle().importKey("raw", toArrayBuffer(raw), { name: "AES-GCM" }, false, [
      "encrypt",
      "decrypt",
    ]);
  }
  const keyMaterial = await subtle().importKey("raw", str2buf(password), { name: "PBKDF2" }, false, [
    "deriveKey",
  ]);
  return subtle().deriveKey(
    { name: "PBKDF2", salt, iterations: k.iter, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

// I parametri KDF sono legati al testo cifrato: alterarli sul server fa fallire lo sblocco.
const blobAad = (k: Kdf): ArrayBuffer => str2buf(`mailcripty/privkey/v${kdfVersion(k)}/${kdfTag(k)}`);

async function wrapJwk(jwk: string, password: string): Promise<EncryptedBlob> {
  const k = currentKdf();
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const wrappingKey = await deriveWrappingKey(password, toArrayBuffer(salt), k);
  const encrypted = await subtle().encrypt(
    { name: "AES-GCM", iv, additionalData: blobAad(k) },
    wrappingKey,
    str2buf(jwk),
  );
  return {
    v: kdfVersion(k),
    ...kdfFields(k),
    salt: buf2b64(salt),
    iv: buf2b64(iv),
    data: buf2b64(encrypted),
  };
}

async function unwrapJwk(blob: EncryptedBlob, password: string): Promise<string> {
  const k = kdfOf(blob);
  const wrappingKey = await deriveWrappingKey(password, b642buf(blob.salt), k);
  const params: AesGcmParams = { name: "AES-GCM", iv: b642buf(blob.iv) };
  if (blob.v !== undefined) params.additionalData = blobAad(k);
  return buf2str(await subtle().decrypt(params, wrappingKey, b642buf(blob.data)));
}

const publicFromPrivate = (privateJwk: string): string => {
  const { n, e } = JSON.parse(privateJwk) as JsonWebKey;
  return JSON.stringify({ kty: "RSA", n, e, alg: "RSA-OAEP-256", ext: true, key_ops: ["encrypt"] });
};

/** Cifra la chiave privata (esportabile) con la Master Password, nel formato corrente. */
export async function encryptPrivateKey(
  privateKey: CryptoKey,
  password: string,
): Promise<EncryptedBlob> {
  return wrapJwk(await exportKey(privateKey), password);
}

/** Cifra una chiave privata fornita in chiaro come JWK (importazione di un backup). */
export async function encryptPrivateJwk(jwkStr: string, password: string): Promise<EncryptedBlob> {
  await importPrivateKey(jwkStr); // rifiuta ciò che non è una chiave privata RSA valida
  return wrapJwk(jwkStr, password);
}

/** Nuova cassetta: genera le chiavi e restituisce subito la chiave privata non esportabile. */
export async function createVault(
  password: string,
): Promise<{ publicKeyJwk: string; blob: EncryptedBlob; privateKey: CryptoKey }> {
  const pair = await generateKeyPair();
  const privateJwk = await exportKey(pair.privateKey);
  return {
    publicKeyJwk: await exportKey(pair.publicKey),
    blob: await wrapJwk(privateJwk, password),
    privateKey: await importPrivateKey(privateJwk),
  };
}

/** Sblocco: chiave non esportabile e indicazione se il blob va riscritto in Argon2id. */
export async function unlockPrivateKey(
  blob: EncryptedBlob,
  password: string,
): Promise<{ privateKey: CryptoKey; needsUpgrade: boolean }> {
  const privateKey = await importPrivateKey(await unwrapJwk(blob, password));
  return { privateKey, needsUpgrade: !isCurrent(kdfOf(blob)) };
}

export async function decryptPrivateKey(
  blob: EncryptedBlob,
  password: string,
): Promise<CryptoKey> {
  return (await unlockPrivateKey(blob, password)).privateKey;
}

/** Cambio di password (o del codice di ripristino) senza mai esporre la chiave privata. */
export async function changeVaultPassword(
  blob: EncryptedBlob,
  oldPassword: string,
  newPassword: string,
): Promise<{ blob: EncryptedBlob; privateKey: CryptoKey }> {
  const jwk = await unwrapJwk(blob, oldPassword);
  return { blob: await wrapJwk(jwk, newPassword), privateKey: await importPrivateKey(jwk) };
}

export async function rewrapPrivateKey(
  blob: EncryptedBlob,
  oldPassword: string,
  newPassword: string,
): Promise<EncryptedBlob> {
  return (await changeVaultPassword(blob, oldPassword, newPassword)).blob;
}

/**
 * Migrazione: stesso contenuto, stessa password, formato corrente. Il risultato viene
 * riaperto prima di essere restituito, così non si salva mai un blob che non si sblocca.
 */
export async function upgradeVaultBlob(blob: EncryptedBlob, password: string): Promise<EncryptedBlob> {
  const jwk = await unwrapJwk(blob, password);
  const upgraded = await wrapJwk(jwk, password);
  if ((await unwrapJwk(upgraded, password)) !== jwk) throw new Error("Migrazione non verificata");
  return upgraded;
}

/** Chiave pubblica contenuta in un backup cifrato, senza esporre quella privata. */
export async function publicJwkFromVault(blob: EncryptedBlob, password: string): Promise<string> {
  return publicFromPrivate(await unwrapJwk(blob, password));
}

const KEY_ID_RE = /^[0-9a-f]{64}$/;
const msgAad = (id: string): ArrayBuffer => str2buf(`mailcripty/msg/v2/${id}`);

/**
 * Ricompone la busta dalle colonne salvate: con `keyId` è una busta v2,
 * senza (righe precedenti) resta la busta a tre campi.
 */
export function messageEnvelope(
  iv: string,
  ciphertext: string,
  encryptedAesKey: string,
  storedKeyId?: string | null,
): EncryptedMessage {
  return storedKeyId
    ? { v: 2, keyId: storedKeyId, iv, ciphertext, encryptedAesKey }
    : { iv, ciphertext, encryptedAesKey };
}

/**
 * Cifratura ibrida: AES-GCM per il testo, RSA-OAEP per la chiave AES.
 * Busta v2: il keyId della chiave del destinatario è legato al testo cifrato come AAD
 * e va salvato accanto agli altri tre campi (colonna `key_id`), altrimenti il messaggio non si apre.
 */
export async function encryptMessage(
  plaintext: string,
  recipientPublicKeyJwk: string,
): Promise<EncryptedMessage> {
  const recipientPublicKey = await importPublicKey(recipientPublicKeyJwk);
  const id = await keyId(recipientPublicKeyJwk);
  const aesKey = await subtle().generateKey({ name: "AES-GCM", length: 256 }, true, [
    "encrypt",
    "decrypt",
  ]);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await subtle().encrypt(
    { name: "AES-GCM", iv: iv, additionalData: msgAad(id) },
    aesKey,
    str2buf(plaintext),
  );
  const exportedAesKey = await subtle().exportKey("raw", aesKey);
  const encryptedAesKey = await subtle().encrypt(
    { name: "RSA-OAEP" },
    recipientPublicKey,
    exportedAesKey,
  );
  return {
    v: 2,
    keyId: id,
    iv: buf2b64(iv),
    ciphertext: buf2b64(ciphertext),
    encryptedAesKey: buf2b64(encryptedAesKey),
  };
}

/* Chiavi degli alias condivisi, collegate alla chiave personale che le ha aperte. */
const linkedKeys = new WeakMap<CryptoKey, Map<string, CryptoKey>>();

export const linkedKeyCount = (personalKey: CryptoKey): number => linkedKeys.get(personalKey)?.size ?? 0;

/** Apre la chiave privata di un alias condiviso con quella personale e la rende usabile in lettura. */
export async function linkSharedKey(wrapped: EncryptedMessage, personalKey: CryptoKey): Promise<void> {
  const jwk = await decryptMessage(wrapped, personalKey);
  const id = await keyId(publicFromPrivate(jwk));
  const keys = linkedKeys.get(personalKey) ?? new Map<string, CryptoKey>();
  keys.set(id, await importPrivateKey(jwk));
  linkedKeys.set(personalKey, keys);
}

/**
 * Decifra le buste v2 (keyId del destinatario legato come AAD) e quelle a tre campi
 * dei messaggi salvati prima del nuovo formato.
 */
export async function decryptMessage(
  message: EncryptedMessage,
  privateKey: CryptoKey,
  expectedKeyId?: string,
): Promise<string> {
  const params: AesGcmParams = { name: "AES-GCM", iv: b642buf(message.iv) };
  if (message.v === 2) {
    if (typeof message.keyId !== "string" || !KEY_ID_RE.test(message.keyId)) {
      throw new Error("Messaggio non valido: keyId mancante");
    }
    if (expectedKeyId && expectedKeyId !== message.keyId) {
      throw new Error("Messaggio cifrato per un'altra chiave");
    }
    params.additionalData = msgAad(message.keyId);
  }
  const rawAesKey = await subtle().decrypt(
    { name: "RSA-OAEP" },
    (message.keyId && linkedKeys.get(privateKey)?.get(message.keyId)) || privateKey,
    b642buf(message.encryptedAesKey),
  );
  const aesKey = await subtle().importKey("raw", rawAesKey, { name: "AES-GCM" }, false, [
    "decrypt",
  ]);
  return buf2str(await subtle().decrypt(params, aesKey, b642buf(message.ciphertext)));
}

/** Cifra dati binari (allegati) con AES-GCM; la chiave AES viene protetta con RSA per ogni destinatario. */
export async function encryptBytes(
  data: ArrayBuffer,
  publicKeysJwk: string[],
): Promise<{ bytes: ArrayBuffer; iv: string; wrappedKeys: string[] }> {
  const aesKey = await subtle().generateKey({ name: "AES-GCM", length: 256 }, true, [
    "encrypt",
    "decrypt",
  ]);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const bytes = await subtle().encrypt({ name: "AES-GCM", iv: iv }, aesKey, data);
  const rawAes = await subtle().exportKey("raw", aesKey);
  const wrappedKeys: string[] = [];
  for (const jwk of publicKeysJwk) {
    const pub = await importPublicKey(jwk);
    wrappedKeys.push(buf2b64(await subtle().encrypt({ name: "RSA-OAEP" }, pub, rawAes)));
  }
  return { bytes, iv: buf2b64(iv), wrappedKeys };
}

export async function decryptBytes(
  bytes: ArrayBuffer,
  iv: string,
  wrappedKey: string,
  privateKey: CryptoKey,
): Promise<ArrayBuffer> {
  // Gli allegati non riportano la chiave usata: prima quella personale, poi quelle degli alias.
  let rawAes: ArrayBuffer | null = null;
  for (const key of [privateKey, ...(linkedKeys.get(privateKey)?.values() ?? [])]) {
    rawAes = await subtle()
      .decrypt({ name: "RSA-OAEP" }, key, b642buf(wrappedKey))
      .catch(() => null);
    if (rawAes) break;
  }
  if (!rawAes) throw new Error("Allegato cifrato per un'altra chiave");
  const aesKey = await subtle().importKey("raw", rawAes, { name: "AES-GCM" }, false, ["decrypt"]);
  return subtle().decrypt({ name: "AES-GCM", iv: b642buf(iv) }, aesKey, bytes);
}

/* ---------- Recovery Kit ---------- */
const RECOVERY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 simboli, niente 0/O/1/I

/** Codice di ripristino ad alta entropia: 32 simboli base32 = 160 bit, a blocchi di 4. */
export function generateRecoveryCode(): string {
  const bytes = window.crypto.getRandomValues(new Uint8Array(32));
  const chars = Array.from(bytes, (b) => RECOVERY_ALPHABET[b & 31]!).join("");
  return chars.match(/.{4}/g)!.join("-");
}

/** Normalizza il codice digitato (maiuscole, senza spazi/trattini). */
export function normalizeRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}
