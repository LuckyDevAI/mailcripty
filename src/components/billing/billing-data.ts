import "@/lib/zod-config";
import { z } from "zod";

export type BillingData = {
  customer_type: "privato" | "azienda";
  full_name: string;
  company_name: string;
  tax_code: string;
  vat_number: string;
  sdi_code: string;
  pec: string;
  address: string;
  postal_code: string;
  city: string;
  province: string;
  country: string;
};

export const EMPTY: BillingData = {
  customer_type: "privato",
  full_name: "",
  company_name: "",
  tax_code: "",
  vat_number: "",
  sdi_code: "",
  pec: "",
  address: "",
  postal_code: "",
  city: "",
  province: "",
  country: "IT",
};

const s = (max: number) => z.string().trim().max(max);
export const billingSchema = z
  .object({
    customer_type: z.enum(["privato", "azienda"]),
    full_name: s(120).min(2, "Inserisci nome e cognome"),
    company_name: s(160),
    tax_code: s(20),
    vat_number: s(20),
    sdi_code: s(7),
    pec: s(160).refine((v) => !v || z.string().email().safeParse(v).success, "PEC non valida"),
    address: s(200).min(3, "Inserisci l'indirizzo"),
    postal_code: s(12).min(3, "CAP non valido"),
    city: s(100).min(2, "Inserisci la città"),
    province: s(40),
    country: s(2).regex(/^[A-Za-z]{2}$/, "Paese: codice di 2 lettere (es. IT)"),
  })
  .superRefine((d, ctx) => {
    const it = d.country.toUpperCase() === "IT";
    if (d.customer_type === "azienda") {
      if (!d.company_name) ctx.addIssue({ code: "custom", path: ["company_name"], message: "Inserisci la ragione sociale" });
      if (!d.vat_number) ctx.addIssue({ code: "custom", path: ["vat_number"], message: "Inserisci la Partita IVA" });
      if (it && !/^(IT)?[0-9]{11}$/i.test(d.vat_number.replace(/\s/g, "")))
        ctx.addIssue({ code: "custom", path: ["vat_number"], message: "Partita IVA italiana: 11 cifre, con prefisso IT facoltativo" });
      if (it && !d.tax_code)
        ctx.addIssue({ code: "custom", path: ["tax_code"], message: "Inserisci il codice fiscale ufficiale" });
      if (!d.province)
        ctx.addIssue({ code: "custom", path: ["province"], message: "Inserisci provincia o regione" });
      if (it && d.sdi_code && !/^[A-Za-z0-9]{7}$/.test(d.sdi_code))
        ctx.addIssue({ code: "custom", path: ["sdi_code"], message: "Codice SDI: 7 caratteri alfanumerici" });
      if (it && !d.sdi_code && !d.pec)
        ctx.addIssue({ code: "custom", path: ["sdi_code"], message: "Inserisci codice SDI o PEC" });
    } else if (it && !/^[A-Za-z0-9]{16}$/.test(d.tax_code)) {
      ctx.addIssue({ code: "custom", path: ["tax_code"], message: "Codice fiscale di 16 caratteri" });
    }
  });

export function billingCheckoutFields(billing: BillingData) {
  const address = {
    countryCode: billing.country.toUpperCase(), postalCode: billing.postal_code,
    firstLine: billing.address, city: billing.city, region: billing.province,
  };
  if (billing.customer_type !== "azienda") return { address };
  let taxIdentifier = billing.vat_number.replace(/\s/g, "").toUpperCase();
  if (billing.country.toUpperCase() === "IT" && /^[0-9]{11}$/.test(taxIdentifier)) taxIdentifier = `IT${taxIdentifier}`;
  return { address, business: { name: billing.company_name, taxIdentifier } };
}

export function billingFromRow(row: Record<string, unknown> | null | undefined): BillingData {
  const data = { ...EMPTY };
  if (row) for (const key of Object.keys(EMPTY) as (keyof BillingData)[]) {
    if (typeof row[key] === "string") (data as Record<string, string>)[key] = row[key];
  }
  return data;
}
