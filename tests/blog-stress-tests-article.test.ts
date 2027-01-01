import { describe, expect, it } from "vitest";
import { BLOG_LANG_CODES } from "../src/lib/blog-languages";
import { getArticleVersions } from "../src/lib/blog-posts";
import { loadPost } from "../src/lib/blog/post-body";

const group = "realistic-security-testing-vs-certifications-continuous-validation";
const at = new Date("2027-01-13T00:10:00Z");

describe("Articolo caricato su stress test e certificazioni", () => {
  it("conserva autore, struttura e tabella in tutte le 20 lingue", async () => {
    const versions = getArticleVersions(group, at);
    expect(versions.map((post) => post.lang)).toEqual(BLOG_LANG_CODES);
    for (const version of versions) {
      const post = await loadPost(version.slug, at);
      expect(post?.author).toBe("Luke Algers");
      expect(post?.sections).toHaveLength(6);
      const tables = post?.sections.flatMap((s) => s.blocks.filter((b) => b.type === "table"));
      expect(tables).toHaveLength(1);
      expect(tables?.[0]?.rows).toHaveLength(6);
      expect(post?.faq).toHaveLength(3);
      expect(post?.checklist.items).toHaveLength(6);
    }
  });
});