import { describe, expect, it } from "vitest";
import { getPost, getPublishedPosts } from "../src/lib/blog-posts";

const SLUG_IT = "privacy-crittografia-germania-svizzera-confronto-giurisdizione";
const SLUG_EN = "privacy-encryption-germany-switzerland-jurisdiction-comparison";
const CHAIN_IT = "catena-crittografia-email-oggetto-cifrato-argon2id-aes-gcm";
const CHAIN_EN = "email-encryption-chain-encrypted-subject-argon2id-aes-gcm";

describe("Pubblicazione programmata degli articoli del blog", () => {
  it("non espone l'articolo prima del 7 gennaio 2027", () => {
    const before = new Date("2027-01-06T23:59:59.000Z");
    expect(getPost(SLUG_IT, before)).toBeUndefined();
    expect(getPost(SLUG_EN, before)).toBeUndefined();
    expect(getPublishedPosts(before).some((post) => post.slug === SLUG_IT || post.slug === SLUG_EN)).toBe(false);
  });

  it("pubblica automaticamente entrambe le lingue il 7 gennaio 2027", () => {
    const publicationDay = new Date("2027-01-07T00:00:00.000Z");
    const italian = getPost(SLUG_IT, publicationDay);
    const english = getPost(SLUG_EN, publicationDay);
    expect(italian?.title).toBe("Privacy e crittografia: Germania e Svizzera a confronto per la protezione delle email");
    expect(english?.alternate).toBe(SLUG_IT);
    expect(getPublishedPosts(publicationDay).filter((post) => post.slug === SLUG_IT || post.slug === SLUG_EN)).toHaveLength(2);
  });

  it("non espone l'articolo sulla catena di cifratura prima del 16 gennaio 2027", () => {
    const before = new Date("2027-01-15T23:59:59.000Z");
    expect(getPost(CHAIN_IT, before)).toBeUndefined();
    expect(getPost(CHAIN_EN, before)).toBeUndefined();
    expect(getPublishedPosts(before).some((post) => post.slug === CHAIN_IT || post.slug === CHAIN_EN)).toBe(false);
  });

  it("pubblica automaticamente la catena di cifratura il 16 gennaio 2027", () => {
    const publicationDay = new Date("2027-01-16T00:00:00.000Z");
    const italian = getPost(CHAIN_IT, publicationDay);
    const english = getPost(CHAIN_EN, publicationDay);
    expect(italian?.title).toBe("La catena crittografica di MailCripty: perché e come cifriamo anche l'oggetto dell'email");
    expect(english?.alternate).toBe(CHAIN_IT);
    expect(getPublishedPosts(publicationDay).filter((post) => post.slug === CHAIN_IT || post.slug === CHAIN_EN)).toHaveLength(2);
  });

  it("continua a mostrare gli articoli già pubblicati", () => {
    const before = new Date("2026-12-26T12:00:00.000Z");
    expect(getPost("infrastruttura-mailcripty-germania-gateway-email-allegati-cifrati", before)?.date).toBe("2026-12-23");
  });
});

const PILLARS_IT = "sicurezza-mailcripty-cifratura-ibrida-open-source-doppia-firma";
const PILLARS_EN = "mailcripty-security-hybrid-encryption-open-source-dual-signatures";

describe("Data provvisoria dei tre pilastri di sicurezza", () => {
  it("tiene entrambe le lingue fuori dal blog prima del 31 gennaio", () => {
    const before = new Date("2027-01-30T23:59:59Z");
    expect(getPost(PILLARS_IT, before)).toBeUndefined();
    expect(getPost(PILLARS_EN, before)).toBeUndefined();
    expect(getPublishedPosts(before).filter(p => [PILLARS_IT, PILLARS_EN].includes(p.slug))).toHaveLength(0);
  });
  it("rende disponibili le due versioni il 31 gennaio", () => {
    const day = new Date("2027-01-31T00:00:00Z");
    expect(getPost(PILLARS_IT, day)?.alternate).toBe(PILLARS_EN);
    expect(getPost(PILLARS_EN, day)?.alternate).toBe(PILLARS_IT);
    expect(getPublishedPosts(day).filter(p => [PILLARS_IT, PILLARS_EN].includes(p.slug))).toHaveLength(2);
  });
});
