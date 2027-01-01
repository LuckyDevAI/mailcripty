import { createPublicKey, generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { ml_dsa87 } from "@noble/post-quantum/ml-dsa.js";
import { describe, expect, it } from "vitest";
import { PQ_CONTEXT, UPDATE_KEYS, doubleSignatureActive, invalidSignatures, type UpdateKeys } from "../src/lib/desktop-signing";
import { DESKTOP_CHECKSUMS } from "../src/lib/desktop-checksums";

type Keys = Partial<UpdateKeys>;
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
const keys: UpdateKeys = { release: [a.pub], approval: [b.pub], releasePq: [], approvalPq: [] };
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
    expect(await invalidSignatures(text, { release: by(a.priv), approval: by(b.priv) }, keys)).toEqual([]);
    expect(await invalidSignatures(text, { release: by(a.priv) }, keys)).toEqual(["approval"]);
    expect(await invalidSignatures(text, { release: by(b.priv), approval: by(b.priv) }, keys)).toEqual(["release"]);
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

describe("firme post-quantistiche degli aggiornamenti desktop", () => {
  const c = ml_dsa87.keygen();
  const d = ml_dsa87.keygen();
  const spki = (raw: Uint8Array) =>
    Buffer.concat([Buffer.from("30820a32300b060960864801650304031303820a2100", "hex"), raw]).toString("base64");
  const pq = (secret: Uint8Array, t = text, context = PQ_CONTEXT) =>
    Buffer.from(ml_dsa87.sign(Buffer.from(t), secret, { context: Buffer.from(context) })).toString("base64");
  const full: UpdateKeys = { ...keys, releasePq: [spki(c.publicKey)], approvalPq: [spki(d.publicKey)] };
  const classic = [by(a.priv), by(b.priv)];

  it("con le chiavi attive servono tutte e quattro le firme", () => {
    expect(verify(text, [...classic, pq(c.secretKey), pq(d.secretKey)], full)).toBe(true);
    expect(verify(text, classic, full)).toBe(false);
    expect(verify(text, [...classic, pq(c.secretKey)], full)).toBe(false);
    expect(verify(text, [pq(c.secretKey), pq(d.secretKey)], full)).toBe(false);
  });
  it("rifiuta firme di un'altra versione, di un altro contesto o con la stessa chiave nei due ruoli", () => {
    expect(verify(text, [...classic, pq(c.secretKey), pq(d.secretKey, "1.0.2|win32|abc")], full)).toBe(false);
    expect(verify(text, [...classic, pq(c.secretKey), pq(d.secretKey, text, "altro")], full)).toBe(false);
    expect(verify(text, [...classic, pq(c.secretKey)], { ...full, approvalPq: full.releasePq })).toBe(false);
  });
  it("le app senza chiavi post-quantistiche accettano anche i pacchetti con quattro firme", () => {
    expect(verify(text, [...classic, pq(c.secretKey), pq(d.secretKey)], keys)).toBe(true);
  });
  it("il pannello segnala la firma post-quantistica mancante", async () => {
    const signatures = { release: by(a.priv), approval: by(b.priv), releasePq: pq(c.secretKey) };
    expect(await invalidSignatures(text, signatures, full)).toEqual(["approvalPq"]);
    expect(await invalidSignatures(text, { ...signatures, approvalPq: pq(d.secretKey) }, full)).toEqual([]);
  });
  it("le chiavi post-quantistiche configurate sono a coppie, diverse e leggibili", () => {
    const { releasePq, approvalPq } = UPDATE_KEYS;
    expect(releasePq.length > 0).toBe(approvalPq.length > 0);
    expect(releasePq.some((k) => approvalPq.includes(k))).toBe(false);
    for (const key of [...releasePq, ...approvalPq]) {
      const der = Buffer.from(key, "base64");
      expect(der.length).toBe(22 + 2592);
      expect(spki(der.subarray(22))).toBe(key);
    }
  });
  it("il verificatore dentro l'app usa la stessa versione della libreria del progetto", () => {
    const { version } = JSON.parse(readFileSync("node_modules/@noble/post-quantum/package.json", "utf8")) as { version: string };
    expect(readFileSync("electron/vendor/ml-dsa.cjs", "utf8").split("\n")[0]).toContain(`@noble/post-quantum ${version} `);
  });
});
