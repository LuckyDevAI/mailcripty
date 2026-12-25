import { describe, expect, it } from "vitest";
import { generateKey } from "openpgp";
import { asMailDomain, bytesToBase64, MTA_STS_POLICY_ID, mtaStsPolicy, parseWkdRequest, wkdHash, wkdLocalPart, wkdResponse } from "../src/lib/mail-interoperability";
import { validateWkdKey } from "../src/lib/openpgp-validation";

describe("WKD standard condiviso tra le due edizioni", () => {
  it("usa SHA-1 e z-base32 del local-part, senza eliminare i punti", async () => {
    expect(await wkdHash("Joe.Doe")).toBe("iy9q119eutrkn8s1mk4r39qejnbu3n5q");
    expect(await wkdHash("joe.doe")).not.toBe(await wkdHash("joedoe"));
    expect(wkdLocalPart("É.JOE")).toBe("É.joe");
  });
  for (const domain of ["mailcripty.com", "mailcripty.eu"] as const) {
    it(`risolve richieste dirette e avanzate sul dominio ${domain}`, async () => {
      const hash = await wkdHash("Joe.Doe");
      expect(parseWkdRequest(new Request(`https://${domain}/.well-known/openpgpkey/hu/${hash}?l=Joe.Doe`))).toEqual({ domain, hash, local: "joe.doe" });
      expect(parseWkdRequest(new Request(`https://openpgpkey.${domain}/.well-known/openpgpkey/${domain}/hu/${hash}`))).toEqual({ domain, hash, local: null });
    });
  }
  it("rifiuta dominio contraffatto, mismatching advanced domain e parametri duplicati", async () => {
    const hash = await wkdHash("joe");
    expect(asMailDomain("mailcripty.eu.evil.test")).toBeNull();
    expect(parseWkdRequest(new Request(`https://evil.test/.well-known/openpgpkey/hu/${hash}`))).toBeNull();
    expect(parseWkdRequest(new Request(`https://openpgpkey.mailcripty.com/.well-known/openpgpkey/mailcripty.eu/hu/${hash}`))).toBeNull();
    expect(parseWkdRequest(new Request(`https://mailcripty.com/.well-known/openpgpkey/hu/${hash}?l=joe&l=other`))).toBeNull();
  });
  it("non consulta il database per hash incoerenti", async () => {
    let calls = 0;
    const hash = await wkdHash("joe");
    const response = await wkdResponse(new Request(`https://mailcripty.com/.well-known/openpgpkey/hu/${hash}?l=other`), async () => { calls++; return null; }, async () => {});
    expect(response.status).toBe(404);
    expect(calls).toBe(0);
  });
  it("una directory vuota non pubblica le vecchie JWK", async () => {
    const hash = await wkdHash("joe");
    const response = await wkdResponse(new Request(`https://mailcripty.com/.well-known/openpgpkey/hu/${hash}`), async () => null, validateWkdKey);
    expect(response.status).toBe(404);
  });
  it("restituisce una vera chiave binaria GET e nessun corpo HEAD su .com e .eu", async () => {
    const { publicKey } = await generateKey({ type: "ecc", curve: "curve25519Legacy", userIDs: [{ email: "joe@mailcripty.com" }, { email: "joe@mailcripty.eu" }], format: "binary" });
    const hash = await wkdHash("joe");
    for (const domain of ["mailcripty.com", "mailcripty.eu"]) {
      for (const method of ["GET", "HEAD"]) {
        const response = await wkdResponse(new Request(`https://${domain}/.well-known/openpgpkey/hu/${hash}?l=joe`, { method }), async () => ({ address: `joe@${domain}`, public_key_base64: bytesToBase64(publicKey) }), validateWkdKey);
        expect(response.status).toBe(200);
        expect(response.headers.get("content-type")).toBe("application/octet-stream");
        expect(response.headers.get("access-control-allow-origin")).toBe("*");
        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(new Uint8Array(await response.arrayBuffer())).toEqual(method === "HEAD" ? new Uint8Array() : publicKey);
      }
    }
  });
  it("rifiuta una chiave privata e identità non corrispondenti", async () => {
    const { publicKey, privateKey } = await generateKey({ type: "ecc", curve: "curve25519Legacy", userIDs: [{ email: "joe@mailcripty.com" }], format: "binary" });
    await expect(validateWkdKey(privateKey, "joe@mailcripty.com")).rejects.toThrow();
    await expect(validateWkdKey(publicKey, "joe@mailcripty.eu")).rejects.toThrow();
    await expect(validateWkdKey(new TextEncoder().encode('{"kty":"RSA"}'), "joe@mailcripty.com")).rejects.toThrow();
  });
  it("fallisce chiusa con 503 per errori del database o certificati incoerenti", async () => {
    const hash = await wkdHash("joe");
    const request = new Request(`https://mailcripty.com/.well-known/openpgpkey/hu/${hash}`);
    expect((await wkdResponse(request, async () => { throw new Error("offline"); }, validateWkdKey)).status).toBe(503);
    expect((await wkdResponse(request, async () => ({ address: "other@mailcripty.com", public_key_base64: "YWJj" }), validateWkdKey)).status).toBe(503);
  });
});

describe("MTA-STS senza alterare i server MX attuali", () => {
  it("usa il nuovo identificativo di policy", () => {
    expect(MTA_STS_POLICY_ID).toBe("2026122502");
  });
  it(".com consente il nodo proprietario mx1 e i tre MX Cloudflare", () => {
    expect(mtaStsPolicy("mailcripty.com")).toBe("version: STSv1\nmode: testing\nmx: mx1.mailcripty.com\nmx: route1.mx.cloudflare.net\nmx: route2.mx.cloudflare.net\nmx: route3.mx.cloudflare.net\nmax_age: 86400\n");
  });
  it(".eu consente mx1 e i tre MX Cloudflare senza cambiare i record MX", () => {
    expect(mtaStsPolicy("mailcripty.eu")).toBe("version: STSv1\nmode: testing\nmx: mx1.mailcripty.com\nmx: route1.mx.cloudflare.net\nmx: route2.mx.cloudflare.net\nmx: route3.mx.cloudflare.net\nmax_age: 86400\n");
  });
});