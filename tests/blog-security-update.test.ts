import { describe, expect, it } from "vitest";
import { getArticleVersions, isBlogPostPublished } from "../src/lib/blog-posts";
import { BLOG_LANG_CODES } from "../src/lib/blog-languages";
import { loadPost } from "../src/lib/blog/post-body";

const group = "mailcripty-security-updates-safe-email-reading-local-ocr";
const before = new Date("2027-01-02T00:09:59.999Z");
const at = new Date("2027-01-02T00:10:00.000Z");

describe("Articolo sicurezza programmato alle 00:10 UTC", () => {
  it("resta nascosto fino all’istante richiesto, compreso il collegamento diretto", async () => {
    expect(getArticleVersions(group, before)).toHaveLength(0);
    expect(await loadPost(group, before)).toBeUndefined();
    expect(await loadPost(`${group}--it`, before)).toBeUndefined();
  });
  it("rende disponibili tutte le 20 lingue esattamente alle 00:10 UTC", async () => {
    const versions = getArticleVersions(group, at);
    expect(versions.map((post) => post.lang)).toEqual(BLOG_LANG_CODES);
    for (const version of versions) {
      expect(version.date).toBe("2027-01-02T00:10:00Z");
      expect(version.dateLabel).toBe("");
      const post = await loadPost(version.slug, at);
      expect(post?.author).toBe("Luke Algers");
      expect(post?.sections).toHaveLength(8);
    }
  });
  it("conserva la pubblicazione a mezzanotte UTC per gli articoli con sola data", () => {
    expect(isBlogPostPublished({ date: "2027-01-02" }, new Date("2027-01-01T23:59:59Z"))).toBe(false);
    expect(isBlogPostPublished({ date: "2027-01-02" }, new Date("2027-01-02T00:00:00Z"))).toBe(true);
    expect(isBlogPostPublished({ date: "invalid" }, at)).toBe(false);
  });
});