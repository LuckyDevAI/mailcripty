import { describe, expect, it } from "vitest";
import { EMPTY, billingSchema, billingCheckoutFields, billingFromRow } from "../src/components/billing/billing-data";
const company = { ...EMPTY, customer_type: "azienda" as const, full_name: "Mario Rossi", company_name: "Studio di prova", tax_code: "RSSMRA80A01H501U", vat_number: "12345678903", address: "Via Prova 10", postal_code: "20100", city: "Milano", province: "MI", sdi_code: "ABC1234" };
describe("Dati fiscali ufficiali", () => {
  it("richiede i dati ufficiali di un cliente aziendale italiano", () => {
    expect(billingSchema.safeParse(company).success).toBe(true);
    for (const key of ["company_name", "vat_number", "tax_code", "address", "postal_code", "city", "province"])
      expect(billingSchema.safeParse({ ...company, [key]: "" }).success).toBe(false);
  });
  it("richiede SDI o PEC e controlla il formato SDI", () => {
    expect(billingSchema.safeParse({ ...company, sdi_code: "" }).success).toBe(false);
    expect(billingSchema.safeParse({ ...company, sdi_code: "", pec: "contabilita@example.org" }).success).toBe(true);
    expect(billingSchema.safeParse({ ...company, sdi_code: "123" }).success).toBe(false);
  });
  it("non dichiara valida una partita IVA italiana dal formato incompleto", () => {
    expect(billingSchema.safeParse({ ...company, vat_number: "123" }).success).toBe(false);
    expect(billingSchema.safeParse({ ...company, vat_number: "IT12345678903" }).success).toBe(true);
  });
  it("trasmette ragione sociale, identificativo fiscale e indirizzo ai campi ufficiali Paddle", () => {
    expect(billingCheckoutFields(company)).toEqual({ address: { countryCode: "IT", postalCode: "20100", firstLine: "Via Prova 10", city: "Milano", region: "MI" }, business: { name: "Studio di prova", taxIdentifier: "IT12345678903" } });
  });
  it("non aggiunge due prefissi fiscali o dati aziendali ai privati", () => {
    expect(billingCheckoutFields({ ...company, vat_number: "IT12345678903" }).business?.taxIdentifier).toBe("IT12345678903");
    expect(billingCheckoutFields({ ...company, customer_type: "privato" })).not.toHaveProperty("business");
  });
  it("permette società estere senza SDI e senza imporre il formato IVA italiano", () => {
    expect(billingSchema.safeParse({ ...company, country: "GB", tax_code: "", vat_number: "GB08172165", sdi_code: "" }).success).toBe(true);
  });
  it("ripristina campi facoltativi nulli senza perdere gli altri dati", () => {
    expect(billingFromRow({ ...company, pec: null })).toEqual({ ...company, pec: "" });
    expect(billingFromRow(null)).toEqual(EMPTY);
  });
});
