import { describe, expect, it } from "vitest";
import {
  ATTACHMENT_CHUNK_BYTES,
  MAX_ATTACHMENT_PARTS,
  PLAN_LIMITS,
  attachmentLimit,
  attachmentPartCount,
  isSecureLinkExpiryDays,
} from "../src/lib/plan-limits";
import { encryptedChunkRange } from "../src/lib/attachment-chunks";

describe("limiti allegati per piano", () => {
  it("Free e Top restano a 25 MB, Pro arriva a 100 MB solo nei messaggi cifrati", () => {
    expect(attachmentLimit("free", "internal")).toBe(25 * 1024 * 1024);
    expect(attachmentLimit("top", "secure")).toBe(25 * 1024 * 1024);
    expect(attachmentLimit("pro", "internal")).toBe(100 * 1024 * 1024);
    expect(attachmentLimit("pro", "external")).toBe(25 * 1024 * 1024);
  });

  it("gli alias sono 4 con Top e 10 con Pro", () => {
    expect(PLAN_LIMITS.free.aliases).toBe(0);
    expect(PLAN_LIMITS.top.aliases).toBe(4);
    expect(PLAN_LIMITS.pro.aliases).toBe(10);
  });

  it("100 MB richiedono esattamente 20 blocchi da 5 MB", () => {
    expect(attachmentPartCount(0)).toBe(1);
    expect(attachmentPartCount(ATTACHMENT_CHUNK_BYTES)).toBe(1);
    expect(attachmentPartCount(ATTACHMENT_CHUNK_BYTES + 1)).toBe(2);
    expect(attachmentPartCount(100 * 1024 * 1024)).toBe(MAX_ATTACHMENT_PARTS);
  });

  it("gli intervalli includono il tag GCM di ogni blocco", () => {
    const size = 2 * ATTACHMENT_CHUNK_BYTES + 64;
    expect(encryptedChunkRange(size, 3, 0)).toEqual({ start: 0, end: ATTACHMENT_CHUNK_BYTES + 15 });
    expect(encryptedChunkRange(size, 3, 2).end - encryptedChunkRange(size, 3, 2).start + 1).toBe(32);
  });

  it("accetta solo le scadenze pubbliche 7, 15 e 30 giorni", () => {
    expect(isSecureLinkExpiryDays(7)).toBe(true);
    expect(isSecureLinkExpiryDays(15)).toBe(true);
    expect(isSecureLinkExpiryDays(30)).toBe(true);
    expect(isSecureLinkExpiryDays(14)).toBe(false);
  });
});
