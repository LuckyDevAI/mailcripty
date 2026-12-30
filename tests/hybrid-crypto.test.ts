import { webcrypto } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as m from "../src/lib/crypto";
import { decryptChat, encryptChat } from "../src/lib/chat-crypto";
import { mlKemKeyOf, unwrapContentKey } from "../src/lib/hybrid-kem";

const pw = "Password-di-prova";
const text = "ciao è un test ✓";
type Vault = Awaited<ReturnType<typeof m.createVault>>;
let rsa: Vault;
let hybrid: Vault;

const stored = (e: m.EncryptedMessage) => m.messageEnvelope(e.iv, e.ciphertext, e.encryptedAesKey, e.keyId);
const alter = (wrapped: string, part: number) => {
  const parts = wrapped.split(".");
  const bytes = Buffer.from(parts[part]!, "base64");
  bytes[5]! ^= 1;
  parts[part] = bytes.toString("base64");
  return parts.join(".");
};

beforeAll(async () => {
  vi.stubGlobal("window", { crypto: webcrypto });
  [rsa, hybrid] = await Promise.all([m.createVault(pw, false), m.createVault(pw, true)]);
}, 60_000);
afterAll(() => vi.unstubAllGlobals());

describe("cifratura ibrida RSA-OAEP + ML-KEM-768", () => {
  it("scrive e rilegge una busta v3 anche dopo il salvataggio e un nuovo sblocco", async () => {
    const e = await m.encryptMessage(text, hybrid.publicKeyJwk);
    expect(e.v).toBe(3);
    expect(e.encryptedAesKey.length).toBeLessThan(2000);
    expect(await m.decryptMessage(stored(e), await m.decryptPrivateKey(hybrid.blob, pw))).toBe(text);
  });

  it("senza chiave ML-KEM del destinatario resta la busta v2", async () => {
    const e = await m.encryptMessage(text, rsa.publicKeyJwk);
    expect(e.v).toBe(2);
    expect(await m.decryptMessage(stored(e), rsa.privateKey)).toBe(text);
  });

  it("la sola chiave RSA non basta: serve anche il segreto ML-KEM", async () => {
    const e = await m.encryptMessage(text, hybrid.publicKeyJwk);
    const privateJwk = await hybridJwk();
    const { mlkem768Seed: _seed, ...onlyRsa } = privateJwk;
    await expect(m.decryptMessage(e, await m.importPrivateKey(JSON.stringify(onlyRsa)))).rejects.toThrow(/ML-KEM/);
    const otherSeed = { ...privateJwk, mlkem768Seed: Buffer.alloc(64, 7).toString("base64") };
    await expect(m.decryptMessage(e, await m.importPrivateKey(JSON.stringify(otherSeed)))).rejects.toThrow();
  });

  it("rifiuta ogni parte alterata, il keyId diverso e la retrocessione a v2", async () => {
    const e = await m.encryptMessage(text, hybrid.publicKeyJwk);
    for (const part of [1, 2, 3]) {
      await expect(
        m.decryptMessage({ ...e, encryptedAesKey: alter(e.encryptedAesKey, part) }, hybrid.privateKey),
      ).rejects.toThrow();
    }
    await expect(m.decryptMessage({ ...e, keyId: "00".repeat(32) }, hybrid.privateKey)).rejects.toThrow();
    await expect(
      m.decryptMessage({ ...e, encryptedAesKey: e.encryptedAesKey.split(".")[1]! }, hybrid.privateKey),
    ).rejects.toThrow();
  });

  it("una chiave ML-KEM alterata blocca l'invio invece di tornare al solo RSA", async () => {
    const jwk = JSON.parse(hybrid.publicKeyJwk) as object;
    await expect(m.encryptMessage(text, JSON.stringify({ ...jwk, mlkem768: "AAAA" }))).rejects.toThrow(/ML-KEM/);
  });

  it("allegati e chat: ogni persona apre la propria copia, con chiavi miste", async () => {
    const data = new TextEncoder().encode("allegato").buffer as ArrayBuffer;
    const f = await m.encryptBytes(data, [hybrid.publicKeyJwk, rsa.publicKeyJwk]);
    expect(f.wrappedKeys.map((k) => k.startsWith("v3."))).toEqual([true, false]);
    for (const [i, v] of [hybrid, rsa].entries()) {
      expect(new TextDecoder().decode(await m.decryptBytes(f.bytes, f.iv, f.wrappedKeys[i]!, v.privateKey))).toBe("allegato");
    }
    const c = await encryptChat(text, hybrid.publicKeyJwk, rsa.publicKeyJwk);
    expect(c.key_for_recipient.startsWith("v3.")).toBe(true);
    expect(await decryptChat(c.iv, c.ciphertext, c.key_for_recipient, hybrid.privateKey)).toBe(text);
    expect(await decryptChat(c.iv, c.ciphertext, c.key_for_sender, rsa.privateKey)).toBe(text);
    await expect(unwrapContentKey(c.key_for_recipient, rsa.privateKey)).rejects.toThrow();
  });
});

async function hybridJwk() {
  const pair = await m.generateHybridKeyPair();
  hybrid = { ...hybrid, publicKeyJwk: pair.publicKeyJwk, privateKey: await m.importPrivateKey(pair.privateJwk) };
  return JSON.parse(pair.privateJwk) as Record<string, unknown>;
}

describe("passaggio di un account esistente", () => {
  it("conserva la posta vecchia e apre la nuova con Master Password, Kit e cambio password", async () => {
    const before = await m.encryptMessage(text, rsa.publicKeyJwk);
    const up = await m.addHybridKey(rsa.blob, pw, "KITNUOVO");
    expect(await m.keyId(up.publicKeyJwk)).toBe(await m.keyId(rsa.publicKeyJwk));
    expect(await m.fingerprint(up.publicKeyJwk)).not.toBe(await m.fingerprint(rsa.publicKeyJwk));
    const after = await m.encryptMessage(text, up.publicKeyJwk);
    const changed = await m.changeVaultPassword(up.recoveryBlob, "KITNUOVO", "nuova-password");
    for (const key of [up.privateKey, await m.decryptPrivateKey(up.blob, pw), changed.privateKey]) {
      expect(await m.decryptMessage(before, key)).toBe(text);
      expect(await m.decryptMessage(after, key)).toBe(text);
    }
    // Il segno riconosciuto dal database è lo stesso su tutte le copie e assente su quelle vecchie.
    const mark = Buffer.from(
      await webcrypto.subtle.digest("SHA-256", new TextEncoder().encode(mlKemKeyOf(up.publicKeyJwk)!)),
    ).toString("hex");
    expect([up.blob.pq, up.recoveryBlob.pq, changed.blob.pq, rsa.blob.pq]).toEqual([mark, mark, mark, undefined]);
    await expect(m.addHybridKey(rsa.blob, "sbagliata", "KIT")).rejects.toThrow();
  }, 60_000);
});
