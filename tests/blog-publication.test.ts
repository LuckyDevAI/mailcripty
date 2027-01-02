import { describe, expect, it } from "vitest";
import { BLOG_LANG_CODES, blogLangDir, blogLanguage, toBlogLang, toSiteLang } from "../src/lib/blog-languages";
import {
  articleGroup,
  findPostMeta,
  getArticleVersions,
  getPublishedPosts,
  getPublishedArticles,
  isBlogPostPublished,
  BLOG_POSTS,
} from "../src/lib/blog-posts";

const SLUG_IT = "privacy-crittografia-germania-svizzera-confronto-giurisdizione";
const SLUG_EN = "privacy-encryption-germany-switzerland-jurisdiction-comparison";
const CHAIN_IT = "catena-crittografia-email-oggetto-cifrato-argon2id-aes-gcm";
const CHAIN_EN = "email-encryption-chain-encrypted-subject-argon2id-aes-gcm";
const PILLARS_IT = "sicurezza-mailcripty-cifratura-ibrida-open-source-doppia-firma";
const PILLARS_EN = "mailcripty-security-hybrid-encryption-open-source-dual-signatures";
const POST_QUANTUM_EN = "post-quantum-email-protection-rsa-ml-kem-768";
const POST_QUANTUM_IT = "protezione-post-quantum-email-rsa-ml-kem-768";

describe("Selezione della lingua del blog", () => {
  const day = new Date("2027-01-01T10:00:00Z");
  it.each(BLOG_LANG_CODES)("mostra ogni articolo pubblicato nella lingua %s", (lang) => {
    const articles = getPublishedArticles(day, lang);
    expect(articles).toHaveLength(10);
    expect(new Set(articles.map(articleGroup)).size).toBe(10);
    expect(articles.every((article) => article.lang === lang)).toBe(true);
    expect(articles.every((article) => isBlogPostPublished(article, day))).toBe(true);
  });
  it("mantiene l’inglese come fallback per una lingua senza traduzione", () => {
    expect(getPublishedArticles(day, "missing").every((article) => article.lang === "en")).toBe(true);
  });
  it.each(BLOG_LANG_CODES)("conserva la lingua %s nel passaggio tra app e articoli", (lang) => {
    expect(toBlogLang(toSiteLang(lang))).toBe(lang);
  });
});

describe("Storia illustrata del 2026", () => {
  const group = "mailcripty-2026-year-in-review";
  const day = new Date("2027-01-01T10:00:00Z");
  it("pubblica il riepilogo il 1° gennaio senza alterare il catalogo del 2026", () => {
    const before = new Date("2026-12-31T23:59:59Z");
    expect(getPublishedArticles(before)).toHaveLength(9);
    expect(getArticleVersions(group, before)).toHaveLength(0);
    expect(getArticleVersions(group, day).map((post) => post.lang)).toEqual(BLOG_LANG_CODES);
  });
  it.each(BLOG_LANG_CODES)("carica soltanto la storia richiesta nella lingua %s", async (lang) => {
    const { loadPost } = await import("../src/lib/blog/post-body");
    const version = getArticleVersions(group, day).find((post) => post.lang === lang);
    expect(version).toBeDefined();
    const post = await loadPost(version!.slug, day);
    expect(post?.lang).toBe(lang);
    expect(post?.author).toBe("Luke Algers");
    const images = post?.sections.flatMap((section) => section.blocks.filter((block) => block.type === "image"));
    expect(images).toHaveLength(7);
    const source = await loadPost(group, day);
    expect(images?.map((image) => image.src)).toEqual(source?.sections.flatMap((section) => section.blocks.filter((block) => block.type === "image").map((image) => image.src)));
  });
});

describe("Pubblicazione programmata degli articoli del blog", () => {
  it("non espone l'articolo prima del 7 gennaio 2027", () => {
    const before = new Date("2027-01-06T23:59:59.000Z");
    expect(isBlogPostPublished(findPostMeta(SLUG_IT)!, before)).toBe(false);
    expect(isBlogPostPublished(findPostMeta(SLUG_EN)!, before)).toBe(false);
    expect(getPublishedPosts(before).some((post) => post.slug === SLUG_IT || post.slug === SLUG_EN)).toBe(false);
  });

  it("pubblica automaticamente entrambe le lingue il 7 gennaio 2027", () => {
    const publicationDay = new Date("2027-01-07T00:10:00.000Z");
    expect(findPostMeta(SLUG_EN)?.title).toBe(
      "Privacy and encryption: Germany and Switzerland compared for email protection",
    );
    expect(findPostMeta(SLUG_IT)?.alternate).toBe(SLUG_EN);
    expect(getPublishedPosts(publicationDay).filter((post) => post.slug === SLUG_IT || post.slug === SLUG_EN)).toHaveLength(2);
  });

  it("non espone l'articolo sulla catena di cifratura prima del 16 gennaio 2027", () => {
    const before = new Date("2027-01-15T23:59:59.000Z");
    expect(isBlogPostPublished(findPostMeta(CHAIN_IT)!, before)).toBe(false);
    expect(isBlogPostPublished(findPostMeta(CHAIN_EN)!, before)).toBe(false);
    expect(getPublishedPosts(before).some((post) => post.slug === CHAIN_IT || post.slug === CHAIN_EN)).toBe(false);
  });

  it("pubblica automaticamente la catena di cifratura il 16 gennaio 2027", () => {
    const publicationDay = new Date("2027-01-16T00:10:00.000Z");
    expect(findPostMeta(CHAIN_IT)?.alternate).toBe(CHAIN_EN);
    expect(getPublishedPosts(publicationDay).filter((post) => post.slug === CHAIN_IT || post.slug === CHAIN_EN)).toHaveLength(2);
  });

  it("continua a mostrare gli articoli già pubblicati", () => {
    const before = new Date("2026-12-26T12:00:00.000Z");
    expect(findPostMeta("infrastruttura-mailcripty-germania-gateway-email-allegati-cifrati")?.date).toBe("2026-12-23");
  });
});

describe("Pubblicazione dei tre pilastri di sicurezza", () => {
  it("tiene entrambe le lingue fuori dal blog prima del 20 gennaio", () => {
    const before = new Date("2027-01-20T00:09:59Z");
    expect(isBlogPostPublished(findPostMeta(PILLARS_IT)!, before)).toBe(false);
    expect(isBlogPostPublished(findPostMeta(PILLARS_EN)!, before)).toBe(false);
    expect(getPublishedPosts(before).filter((p) => [PILLARS_IT, PILLARS_EN].includes(p.slug))).toHaveLength(0);
  });

  it("rende disponibili le due versioni il 20 gennaio", () => {
    const day = new Date("2027-01-20T00:10:00Z");
    expect(findPostMeta(PILLARS_IT)?.alternate).toBe(PILLARS_EN);
    expect(findPostMeta(PILLARS_EN)?.alternate).toBe(PILLARS_IT);
    expect(getPublishedPosts(day).filter((p) => [PILLARS_IT, PILLARS_EN].includes(p.slug))).toHaveLength(2);
  });
});

describe("Articolo sulla protezione post-quantum", () => {
  it("rende disponibili tutte le 20 lingue solo dalla data programmata", () => {
    expect(getArticleVersions(POST_QUANTUM_EN, new Date("2027-01-10T00:09:59Z"))).toHaveLength(0);
    const versions = getArticleVersions(POST_QUANTUM_EN, new Date("2027-01-10T00:10:00Z"));
    expect(versions.map((post) => post.lang)).toEqual(BLOG_LANG_CODES);
    for (const post of versions) {
      expect(post.author).toBe("Luke Algers");
      expect(post.date).toBe("2027-01-10T00:10:00Z");
    }
  });

  it("resta nascosto prima del 10 gennaio 2027 e poi mostra prima l'inglese", () => {
    const before = new Date("2027-01-10T00:09:59Z");
    expect(isBlogPostPublished(findPostMeta(POST_QUANTUM_EN)!, before)).toBe(false);
    expect(isBlogPostPublished(findPostMeta(POST_QUANTUM_IT)!, before)).toBe(false);

    const day = new Date("2027-01-10T00:10:00Z");
    const versions = getArticleVersions(POST_QUANTUM_EN, day);
    expect(versions[0]?.lang).toBe("en");
    expect(versions[0]?.slug).toBe(POST_QUANTUM_EN);
    expect(versions.some((post) => post.slug === POST_QUANTUM_IT)).toBe(true);
    expect(findPostMeta(POST_QUANTUM_EN)?.author).toBe("Luke Algers");
    expect(findPostMeta(POST_QUANTUM_IT)?.alternate).toBe(POST_QUANTUM_EN);
  });
});

describe("Autore e ordine delle lingue", () => {
  it("mostra Luke Algers come autore di ogni articolo", () => {
    expect(BLOG_POSTS.length).toBeGreaterThan(0);
    for (const post of BLOG_POSTS) {
      expect(post.author).toBe("Luke Algers");
    }
  });

  it("mette l'inglese prima dell'italiano dentro ogni articolo", () => {
    const day = new Date("2027-01-31T00:10:00Z");
    const posts = getPublishedPosts(day);
    const groups = new Map<string, string[]>();
    for (const post of posts) {
      const group = articleGroup(post);
      const langs = groups.get(group);
      if (langs) langs.push(post.lang);
      else groups.set(group, [post.lang]);
    }
    for (const [, langs] of groups) {
      if (langs.includes("en") && langs.includes("it")) {
        expect(langs.indexOf("en")).toBeLessThan(langs.indexOf("it"));
      }
    }
  });

  it("elenca la versione inglese prima di quella italiana in BLOG_POSTS", () => {
    const groups = new Map<string, string[]>();
    for (const post of BLOG_POSTS) {
      const group = articleGroup(post);
      const langs = groups.get(group);
      if (langs) langs.push(post.lang);
      else groups.set(group, [post.lang]);
    }
    for (const [group, langs] of groups) {
      if (langs.includes("en") && langs.includes("it")) {
        expect(langs.indexOf("en"), group).toBeLessThan(langs.indexOf("it"));
      }
    }
  });
});

describe("Le 20 lingue principali del blog", () => {
  it("elenca esattamente le 20 lingue memorizzate, con l'inglese in testa", () => {
    expect(BLOG_LANG_CODES).toEqual([
      "en", "it", "de", "es", "fr", "pt", "nl", "pl", "ru", "uk",
      "tr", "ar", "hi", "id", "ja", "ko", "th", "vi", "zh-Hans", "zh-Hant",
    ]);
  });

  it("segna come da destra a sinistra solo l'arabo", () => {
    expect(BLOG_LANG_CODES.filter((code) => blogLangDir(code) === "rtl")).toEqual(["ar"]);
  });

  it("ha un'etichetta e un codice hreflang per ogni lingua", () => {
    for (const code of BLOG_LANG_CODES) {
      const language = blogLanguage(code);
      expect(language?.label?.length).toBeGreaterThan(0);
      expect(language?.hreflang?.length).toBeGreaterThan(0);
    }
  });

  it("raggruppa le lingue di uno stesso articolo sull'inglese", () => {
    const day = new Date("2027-01-31T00:10:00Z");
    const versions = getArticleVersions(PILLARS_EN, day);
    expect(versions[0]?.lang).toBe("en");
    expect(versions[0]?.slug).toBe(PILLARS_EN);
    expect(versions.map((v) => v.lang)).toContain("it");
    for (const version of versions) {
      expect(articleGroup(version)).toBe(PILLARS_EN);
    }
  });
  it("ogni articolo inglese ha la versione in tutte le 20 lingue", async () => {
    const { BLOG_POSTS } = await import("../src/lib/blog-posts");
    const { BLOG_LANGUAGES } = await import("../src/lib/blog-languages");
    const { TRANSLATION_META } = await import("../src/lib/blog/translation-index");
    const all = [...BLOG_POSTS, ...TRANSLATION_META];
    for (const post of BLOG_POSTS.filter((p) => p.lang === "en"))
      for (const { code } of BLOG_LANGUAGES.filter((l) => l.code !== "en"))
        expect(all.some((p) => p.lang === code && p.alternate === post.slug), `${post.slug} ${code}`).toBe(true);
  });
});
