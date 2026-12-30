import { createPublicKey, generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { UPDATE_KEYS, doubleSignatureActive, invalidSignatures } from "../src/lib/desktop-signing";
import { DESKTOP_CHECKSUMS } from "../src/lib/desktop-checksums";

type Keys = { release: string[]; approval: string[] };
const { verifyUpdateSignatures: verify } = createRequire(import.meta.url)("../electron/update-signatures.cjs") as {
  verifyUpdateSignatures: (message: string, signatures: string[], keys: Keys) => boolean;
};

const pair = () => {
  const k = generateKeyPairSync("ed25519");
  return { priv: k.privateKey, pub: k.publicKey.export({ format: "der", type: "spki" }).toString("base64") };
};
const a = pair();
const b = pair();
const other = pair();
const keys = { release: [a.pub], approval: [b.pub] };
const text = "1.0.3|win32|abc";
const by = (k: KeyObject, t = text) => sign(null, Buffer.from(t), k).toString("base64");

describe("doppia firma degli aggiornamenti desktop", () => {
  it("accetta solo due firme valide di due chiavi diverse", () => {
    expect(verify(text, [by(a.priv), by(b.priv)], keys)).toBe(true);
    expect(verify(text, [by(a.priv)], keys)).toBe(false);
    expect(verify(text, [by(b.priv)], keys)).toBe(false);
    expect(verify(text, [by(a.priv), by(a.priv)], keys)).toBe(false);
    expect(verify(text, [by(a.priv), by(other.priv)], keys)).toBe(false);
    expect(verify(text, [by(a.priv), by(b.priv, "1.0.2|win32|abc")], keys)).toBe(false);
  });
  it("rifiuta la stessa chiave usata nei due ruoli e un elenco di chiavi vuoto", () => {
    expect(verify(text, [by(a.priv)], { release: [a.pub], approval: [a.pub] })).toBe(false);
    expect(verify(text, [by(a.priv)], { release: [], approval: [] })).toBe(false);
  });
  it("il pannello segnala quale firma manca", async () => {
    expect(await invalidSignatures(text, by(a.priv), by(b.priv), keys)).toEqual([]);
    expect(await invalidSignatures(text, by(a.priv), "", keys)).toEqual(["approval"]);
    expect(await invalidSignatures(text, by(b.priv), by(b.priv), keys)).toEqual(["release"]);
  });
  it("le chiavi configurate nell'app sono due Ed25519 diverse e la doppia firma è attiva", () => {
    expect(doubleSignatureActive).toBe(true);
    expect(UPDATE_KEYS.release.length).toBeGreaterThan(0);
    expect(UPDATE_KEYS.approval.length).toBeGreaterThan(0);
    expect(UPDATE_KEYS.release.some((k) => UPDATE_KEYS.approval.includes(k))).toBe(false);
    for (const spki of [...UPDATE_KEYS.release, ...UPDATE_KEYS.approval]) {
      const key = createPublicKey({ key: Buffer.from(spki, "base64"), format: "der", type: "spki" });
      expect(key.asymmetricKeyType).toBe("ed25519");
    }
  });
  it("una firma fatta con una chiave qualsiasi non approvata viene rifiutata", () => {
    expect(verify(text, [by(a.priv), by(other.priv)], UPDATE_KEYS)).toBe(false);
    expect(verify(text, [by(a.priv), by(b.priv)], UPDATE_KEYS)).toBe(false);
  });
  it("i pacchetti già pubblicati restano verificabili con la chiave attuale", () => {
    const signature = "fZXcem635GnxVKFrZ0BBXBC/CTr0gUiX+n6nDUcmGhf5Ieab46N9hfBnx/hV9ozrn5uB/nJf6eMgAYgUHsSKBg==";
    expect(verify(`1.0.2|win32|${DESKTOP_CHECKSUMS.win32}`, [signature], { release: UPDATE_KEYS.release, approval: [] })).toBe(true);
  });
});
