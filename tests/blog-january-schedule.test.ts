import { describe, expect, it } from "vitest";
import { BLOG_LANG_CODES } from "../src/lib/blog-languages";
import { articleGroup, BLOG_INDEX, getArticleVersions } from "../src/lib/blog-posts";
import { loadPost } from "../src/lib/blog/post-body";

const schedule = [
  ["mailcripty-security-updates-safe-email-reading-local-ocr", "2027-01-02T00:10:00Z"],
  ["privacy-encryption-germany-switzerland-jurisdiction-comparison", "2027-01-07T00:10:00Z"],
  ["mailcripty-security-hybrid-encryption-open-source-dual-signatures", "2027-01-20T00:10:00Z"],
  ["email-encryption-chain-encrypted-subject-argon2id-aes-gcm", "2027-01-16T00:10:00Z"],
  ["post-quantum-email-protection-rsa-ml-kem-768", "2027-01-10T00:10:00Z"],
  ["realistic-security-testing-vs-certifications-continuous-validation", "2027-01-13T00:10:00Z"],
  ["email-migration-protocols-formats-zero-knowledge-security", "2027-01-25T00:10:00Z"],
] as const;

describe("Calendario di gennaio alle 00:10 UTC", () => {
  it.each(schedule)("pubblica %s in 20 lingue solo all’istante %s", async (group, date) => {
    const at = new Date(date);
    const before = new Date(at.getTime() - 1);
    const versions = BLOG_INDEX.filter((post) => articleGroup(post) === group);
    expect(versions).toHaveLength(20);
    expect(getArticleVersions(group, before)).toHaveLength(0);
    expect(getArticleVersions(group, at).map((post) => post.lang)).toEqual(BLOG_LANG_CODES);
    for (const version of versions) {
      expect(version.date).toBe(date);
      expect(await loadPost(version.slug, before)).toBeUndefined();
      expect((await loadPost(version.slug, at))?.date).toBe(date);
    }
  });
});