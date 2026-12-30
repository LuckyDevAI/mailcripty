import { webcrypto } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as m from "../src/lib/crypto";

const subtle = webcrypto.subtle;
const b64 = (u: ArrayBuffer | Uint8Array) =>
  Buffer.from(u instanceof Uint8Array ? u : new Uint8Array(u)).toString("base64");
const pw = "MASTER5566-test";
const text = "ciao è un test ✓";

let pair: CryptoKeyPair;
let pubJwk: string;
let blob: m.EncryptedBlob;
let legacy: m.EncryptedBlob;

async function pbkdf2Blob(iterations: number, extra: object, aad?: string): Promise<m.EncryptedBlob> {
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const km = await subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
  const wk = await subtle.deriveKey(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    km,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"],
  );
  const jwk = JSON.stringify(await subtle.exportKey("jwk", pair.privateKey));
  const params = aad
    ? { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(aad) }
    : { name: "AES-GCM", iv };
  const data = await subtle.encrypt(params, wk, new TextEncoder().encode(jwk));
  return { ...extra, salt: b64(salt), iv: b64(iv), data: b64(data) };
}

beforeAll(async () => {
  vi.stubGlobal("window", { crypto: webcrypto });
  pair = await m.generateKeyPair();
  pubJwk = await m.exportKey(pair.publicKey);
  blob = await m.encryptPrivateKey(pair.privateKey, pw);
  legacy = await pbkdf2Blob(250_000, {});
}, 60_000);
afterAll(() => vi.unstubAllGlobals());

describe("Master Password con Argon2id", () => {
  it("scrive blob v3 Argon2id a 64 MiB e 3 passate", () => {
    expect(blob).toMatchObject({ v: 3, kdf: "ARGON2ID", m: 65_536, t: 3, p: 1 });
  });

  it("sblocca con la password giusta, chiave non esportabile, nessuna migrazione", async () => {
    const r = await m.unlockPrivateKey(blob, pw);
    expect(r.needsUpgrade).toBe(false);
    expect(r.privateKey.extractable).toBe(false);
    await expect(subtle.exportKey("jwk", r.privateKey)).rejects.toThrow();
    const em = await m.encryptMessage(text, pubJwk);
    expect(await m.decryptMessage(em, r.privateKey)).toBe(text);
  });

  it("rifiuta la password errata", async () => {
    await expect(m.decryptPrivateKey(blob, "sbagliata")).rejects.toThrow();
  });

  it("apre il blob precedente (PBKDF2 250.000) e lo migra ad Argon2id", async () => {
    const r = await m.unlockPrivateKey(legacy, pw);
    expect(r.needsUpgrade).toBe(true);
    const upgraded = await m.upgradeVaultBlob(legacy, pw);
    expect(upgraded).toMatchObject({ v: 3, kdf: "ARGON2ID" });
    const again = await m.unlockPrivateKey(upgraded, pw);
    expect(again.needsUpgrade).toBe(false);
    const em = await m.encryptMessage(text, pubJwk);
    expect(await m.decryptMessage(em, again.privateKey)).toBe(text);
    await expect(m.upgradeVaultBlob(legacy, "sbagliata")).rejects.toThrow();
  });

  it("apre e migra anche un blob PBKDF2 v2 a 600.000 iterazioni", async () => {
    const v2 = await pbkdf2Blob(
      600_000,
      { v: 2, kdf: "PBKDF2-SHA256", iter: 600_000 },
      "mailcripty/privkey/v2/PBKDF2-SHA256/600000",
    );
    expect((await m.unlockPrivateKey(v2, pw)).needsUpgrade).toBe(true);
  });

  it("rifiuta parametri KDF alterati dal server", async () => {
    const bad = (patch: object) => m.unlockPrivateKey({ ...blob, ...patch } as m.EncryptedBlob, pw);
    await expect(bad({ v: 2, kdf: "PBKDF2-SHA256", iter: 1000 })).rejects.toThrow(/KDF/);
    await expect(bad({ v: 9 })).rejects.toThrow(/KDF/);
    await expect(bad({ kdf: "NONE" })).rejects.toThrow(/KDF/);
    await expect(bad({ m: 8 })).rejects.toThrow(/KDF/);
    await expect(bad({ m: 999_999_999 })).rejects.toThrow(/KDF/);
    await expect(bad({ t: 1 })).rejects.toThrow(/KDF/);
    // Declassamento: togliere la versione non riporta al vecchio formato.
    const { v: _v, kdf: _k, m: _m, t: _t, p: _p, ...stripped } = blob;
    await expect(m.unlockPrivateKey(stripped, pw)).rejects.toThrow();
    // Parametri validi ma diversi da quelli usati: l'AAD fa fallire la decifratura.
    await expect(bad({ t: 4 })).rejects.toThrow();
  });

  it("cambia la password senza esporre la chiave", async () => {
    const next = "NUOVA-password-123";
    const changed = await m.changeVaultPassword(blob, pw, next);
    expect(changed.privateKey.extractable).toBe(false);
    const em = await m.encryptMessage(text, pubJwk);
    expect(await m.decryptMessage(em, await m.decryptPrivateKey(changed.blob, next))).toBe(text);
    await expect(m.decryptPrivateKey(changed.blob, pw)).rejects.toThrow();
    await expect(m.rewrapPrivateKey(blob, "sbagliata", next)).rejects.toThrow();
  });

  it("crea una nuova cassetta con chiave di sessione non esportabile", async () => {
    const vault = await m.createVault(pw, false);
    expect(vault.privateKey.extractable).toBe(false);
    expect(vault.blob.kdf).toBe("ARGON2ID");
    const em = await m.encryptMessage(text, vault.publicKeyJwk);
    expect(await m.decryptMessage(em, vault.privateKey)).toBe(text);
    expect(JSON.parse(await m.publicJwkFromVault(vault.blob, pw)).n).toBe(JSON.parse(vault.publicKeyJwk).n);
  });
});

describe("Chiavi pubbliche e impronta", () => {
  it("impronta SHA-256 in 8 gruppi da 4, diversa per chiavi diverse", async () => {
    const fp = await m.fingerprint(pubJwk);
    expect(fp).toMatch(/^([0-9A-F]{4} ){7}[0-9A-F]{4}$/);
    const other = await m.exportKey((await m.generateKeyPair()).publicKey);
    expect(await m.fingerprint(other)).not.toBe(fp);
    expect(await m.keyId(pubJwk)).toHaveLength(64);
  });

  it("rifiuta chiavi pubbliche deboli o malformate", async () => {
    const good = JSON.parse(pubJwk) as Record<string, unknown>;
    const weak = await subtle.generateKey(
      { name: "RSA-OAEP", modulusLength: 1024, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
      true,
      ["encrypt", "decrypt"],
    );
    const weakJwk = JSON.stringify(await subtle.exportKey("jwk", weak.publicKey));
    await expect(m.importPublicKey(weakJwk)).rejects.toThrow(/1024 bit/);
    await expect(m.importPublicKey(JSON.stringify({ ...good, e: "AAAAAw" }))).rejects.toThrow(/esponente/);
    await expect(m.importPublicKey(JSON.stringify({ ...good, d: "xx" }))).rejects.toThrow(/privato/);
    await expect(m.importPublicKey(JSON.stringify({ kty: "oct", k: "AA" }))).rejects.toThrow(/tipo/);
    await expect(m.encryptMessage("x", JSON.stringify({ ...good, n: "AQAB" }))).rejects.toThrow();
    await expect(m.importPublicKey("non json")).rejects.toThrow();
  });
});

describe("Messaggi e allegati", () => {
  it("scrive buste v2 legate al keyId del destinatario", async () => {
    const priv = await m.decryptPrivateKey(legacy, pw);
    const em = await m.encryptMessage(text, pubJwk);
    expect(em.v).toBe(2);
    expect(em.keyId).toBe(await m.keyId(pubJwk));
    // Andata e ritorno attraverso le colonne del database.
    const stored = m.messageEnvelope(em.iv, em.ciphertext, em.encryptedAesKey, em.keyId);
    expect(await m.decryptMessage(stored, priv)).toBe(text);
    // Senza il keyId salvato, o con uno diverso, la busta non si apre.
    await expect(m.decryptMessage(m.messageEnvelope(em.iv, em.ciphertext, em.encryptedAesKey, null), priv)).rejects.toThrow();
    await expect(m.decryptMessage({ ...em, keyId: "00".repeat(32) }, priv)).rejects.toThrow();
    await expect(m.decryptMessage({ ...em, keyId: "non-valido" }, priv)).rejects.toThrow(/keyId/);
  });

  it("apre ancora le buste a tre campi dei messaggi precedenti", async () => {
    const priv = await m.decryptPrivateKey(legacy, pw);
    const aes = await subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
    const iv = webcrypto.getRandomValues(new Uint8Array(12));
    const ct = await subtle.encrypt({ name: "AES-GCM", iv }, aes, new TextEncoder().encode(text));
    const wrapped = await subtle.encrypt({ name: "RSA-OAEP" }, pair.publicKey, await subtle.exportKey("raw", aes));
    expect(await m.decryptMessage(m.messageEnvelope(b64(iv), b64(ct), b64(wrapped), null), priv)).toBe(text);
  });

  it("legge i messaggi v2 e rifiuta un keyId alterato", async () => {
    const priv = await m.decryptPrivateKey(legacy, pw);
    const id = await m.keyId(pubJwk);
    const aes = await subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
    const iv = webcrypto.getRandomValues(new Uint8Array(12));
    const ct = await subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(`mailcripty/msg/v2/${id}`) },
      aes,
      new TextEncoder().encode(text),
    );
    const wrapped = await subtle.encrypt({ name: "RSA-OAEP" }, pair.publicKey, await subtle.exportKey("raw", aes));
    const v2 = { v: 2 as const, keyId: id, iv: b64(iv), ciphertext: b64(ct), encryptedAesKey: b64(wrapped) };
    expect(await m.decryptMessage(v2, priv)).toBe(text);
    await expect(m.decryptMessage({ ...v2, keyId: "00".repeat(32) }, priv)).rejects.toThrow();
    await expect(m.decryptMessage(v2, priv, "ff".repeat(32))).rejects.toThrow(/altra chiave/);
  });

  it("cifra e decifra gli allegati", async () => {
    const priv = await m.decryptPrivateKey(legacy, pw);
    const data = webcrypto.getRandomValues(new Uint8Array(5000)).buffer;
    const enc = await m.encryptBytes(data, [pubJwk]);
    const dec = await m.decryptBytes(enc.bytes, enc.iv, enc.wrappedKeys[0]!, priv);
    expect(new Uint8Array(dec)).toEqual(new Uint8Array(data));
  });
});
