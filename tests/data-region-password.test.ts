import { webcrypto } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { encryptPrivateKey, generateKeyPair, type EncryptedBlob } from "../src/lib/crypto";
import { verifyDataRegionPassword } from "../src/lib/data-region-password";

let blob: EncryptedBlob;
const password = "Password sintetica solo per il test!";
beforeAll(async () => {
  vi.stubGlobal("window", { crypto: webcrypto });
  blob = await encryptPrivateKey((await generateKeyPair()).privateKey, password);
});
afterAll(() => vi.unstubAllGlobals());
describe("Master Password per Global", () => {
  it("accetta solo la password che decifra la chiave, senza restituirla", async () => {
    await expect(verifyDataRegionPassword(blob, password)).resolves.toBeUndefined();
  });
  it("rifiuta una password errata", async () => {
    await expect(verifyDataRegionPassword(blob, "errata")).rejects.toThrow();
  });
  it("rifiuta chiave assente o password vuota", async () => {
    await expect(verifyDataRegionPassword(null, password)).rejects.toThrow();
    await expect(verifyDataRegionPassword(blob, "")).rejects.toThrow();
  });
  it("rifiuta chiavi malformate e cifratura alterata", async () => {
    await expect(verifyDataRegionPassword({ salt: 1 }, password)).rejects.toThrow();
    await expect(verifyDataRegionPassword({ ...blob, data: "AAAA" }, password)).rejects.toThrow();
  });
});
