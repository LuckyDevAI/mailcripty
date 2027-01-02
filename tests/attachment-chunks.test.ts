import { webcrypto } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  createSecureAttachmentCipher,
  decryptAttachmentChunk,
  decryptAttachmentMetadata,
  encryptAttachmentChunk,
  encryptAttachmentMetadata,
  type AttachmentCipher,
} from "../src/lib/attachment-chunks";

const attachmentId = "11111111-1111-4111-8111-111111111111";
let cipher: AttachmentCipher;

beforeAll(async () => {
  vi.stubGlobal("window", { crypto: webcrypto });
  cipher = await createSecureAttachmentCipher("ABCD2345", Buffer.alloc(16, 7).toString("base64"));
});
afterAll(() => vi.unstubAllGlobals());

describe("allegati cifrati a blocchi", () => {
  it("cifra e riapre due blocchi con tag GCM e AAD legati all’indice", async () => {
    const first = new TextEncoder().encode("primo blocco").buffer as ArrayBuffer;
    const second = new TextEncoder().encode("secondo blocco ✓").buffer as ArrayBuffer;
    const encryptedFirst = await encryptAttachmentChunk(cipher.key, attachmentId, cipher.noncePrefix, 0, first, false);
    const encryptedSecond = await encryptAttachmentChunk(cipher.key, attachmentId, cipher.noncePrefix, 1, second, true);
    expect(encryptedFirst.byteLength).toBe(first.byteLength + 16);
    expect(encryptedSecond.byteLength).toBe(second.byteLength + 16);
    expect(new TextDecoder().decode(await decryptAttachmentChunk(cipher.key, attachmentId, cipher.noncePrefix, 0, encryptedFirst.buffer as ArrayBuffer, false))).toBe("primo blocco");
    expect(new TextDecoder().decode(await decryptAttachmentChunk(cipher.key, attachmentId, cipher.noncePrefix, 1, encryptedSecond.buffer as ArrayBuffer, true))).toBe("secondo blocco ✓");
    await expect(decryptAttachmentChunk(cipher.key, attachmentId, cipher.noncePrefix, 1, encryptedFirst.buffer as ArrayBuffer, true)).rejects.toThrow();
  });

  it("protegge nome, tipo e dimensione nei metadati", async () => {
    const encrypted = await encryptAttachmentMetadata(cipher.key, attachmentId, { name: "documento.pdf", mime: "application/pdf", size: 12345 });
    await expect(decryptAttachmentMetadata(cipher.key, attachmentId, encrypted)).resolves.toEqual({ name: "documento.pdf", mime: "application/pdf", size: 12345 });
    await expect(decryptAttachmentMetadata(cipher.key, "22222222-2222-4222-8222-222222222222", encrypted)).rejects.toThrow();
  });
});
