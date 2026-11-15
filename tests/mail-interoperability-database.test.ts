import { describe, expect, it } from "vitest";

const url = process.env["WKD_TEST_URL"];
const key = process.env["WKD_TEST_PUBLIC_KEY"];

async function call(path: string, body?: object): Promise<Response> {
  if (!url || !key) throw new Error("Missing public test configuration");
  return fetch(`${url}/rest/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: { apikey: key, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

describe.skipIf(!url || !key)("Directory OpenPGP: accesso pubblico reale", () => {
  it("consente lookup puntuale .com/.eu senza rivelare account privi di chiavi", async () => {
    for (const domain of ["mailcripty.com", "mailcripty.eu"]) {
      const response = await call("rpc/lookup_wkd_key", { _domain: domain, _hash: "iy9q119eutrkn8s1mk4r39qejnbu3n5q", _local: "Joe.Doe" });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual([]);
    }
  });
  it("non consente ai visitatori di elencare la directory", async () => {
    expect((await call("mail_openpgp_keys?select=*")).status).toBe(401);
  });
  it("non consente ai visitatori di pubblicare una chiave", async () => {
    expect((await call("mail_openpgp_keys", { address: "joe@mailcripty.com", domain: "mailcripty.com" })).status).toBe(401);
  });
  it("rifiuta il lookup di domini arbitrari", async () => {
    const response = await call("rpc/lookup_wkd_key", { _domain: "evil.test", _hash: "iy9q119eutrkn8s1mk4r39qejnbu3n5q", _local: null });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([]);
  });
});