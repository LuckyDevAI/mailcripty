import { useEffect, useState } from "react";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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

const EMPTY: BillingData = {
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
const schema = z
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
      if (it && !d.sdi_code && !d.pec)
        ctx.addIssue({ code: "custom", path: ["sdi_code"], message: "Inserisci codice SDI o PEC" });
    } else if (it && !/^[A-Za-z0-9]{16}$/.test(d.tax_code)) {
      ctx.addIssue({ code: "custom", path: ["tax_code"], message: "Codice fiscale di 16 caratteri" });
    }
  });

export function BillingDetailsDialog({
  open,
  onOpenChange,
  userId,
  planName,
  onConfirmed,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  userId: string;
  planName: string;
  onConfirmed: (data: BillingData) => void;
}) {
  const [data, setData] = useState<BillingData>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    void supabase
      .from("billing_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data: row }) => {
        if (!row) return;
        const r = row as Record<string, unknown>;
        const next = { ...EMPTY };
        (Object.keys(EMPTY) as (keyof BillingData)[]).forEach((k) => {
          if (typeof r[k] === "string") (next as Record<string, string>)[k] = r[k] as string;
        });
        setData(next);
      });
  }, [open, userId]);

  const set = (k: keyof BillingData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setData((d) => ({ ...d, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => (errs[String(i.path[0])] ??= i.message));
      setErrors(errs);
      return;
    }
    setErrors({});
    setSaving(true);
    const d = parsed.data;
    const row = {
      user_id: userId,
      customer_type: d.customer_type,
      full_name: d.full_name,
      company_name: d.company_name || null,
      tax_code: d.tax_code ? d.tax_code.toUpperCase() : null,
      vat_number: d.vat_number || null,
      sdi_code: d.sdi_code ? d.sdi_code.toUpperCase() : null,
      pec: d.pec || null,
      address: d.address,
      postal_code: d.postal_code,
      city: d.city,
      province: d.province || null,
      country: d.country.toUpperCase(),
    };
    const { error } = await supabase.from("billing_profiles").upsert(row);
    setSaving(false);
    if (error) {
      toast.error("Impossibile salvare i dati di fatturazione", { description: error.message });
      return;
    }
    onOpenChange(false);
    onConfirmed({ ...d, country: row.country });
  };

  const field = (k: keyof BillingData, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="space-y-1">
      <Label htmlFor={`bill-${k}`}>{label}</Label>
      <Input id={`bill-${k}`} value={data[k]} onChange={set(k)} {...props} />
      {errors[k] && <p className="text-xs text-destructive">{errors[k]}</p>}
    </div>
  );

  const az = data.customer_type === "azienda";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Dati per fattura / ricevuta</DialogTitle>
          <DialogDescription>
            Piano {planName}: inserisci i tuoi dati fiscali e l'indirizzo. Li useremo per emettere il documento.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(["privato", "azienda"] as const).map((t) => (
              <Button
                key={t}
                type="button"
                variant={data.customer_type === t ? "default" : "outline"}
                onClick={() => setData((d) => ({ ...d, customer_type: t }))}
              >
                {t === "privato" ? "Privato (ricevuta)" : "Azienda / P.IVA (fattura)"}
              </Button>
            ))}
          </div>
          {field("full_name", "Nome e cognome *", { autoComplete: "name" })}
          {az && field("company_name", "Ragione sociale *", { autoComplete: "organization" })}
          <div className="grid grid-cols-2 gap-3">
            {field("tax_code", az ? "Codice fiscale" : "Codice fiscale *")}
            {az && field("vat_number", "Partita IVA *")}
          </div>
          {az && (
            <div className="grid grid-cols-2 gap-3">
              {field("sdi_code", "Codice SDI")}
              {field("pec", "PEC", { type: "email" })}
            </div>
          )}
          {field("address", "Indirizzo *", { autoComplete: "street-address" })}
          <div className="grid grid-cols-3 gap-3">
            {field("postal_code", "CAP *", { autoComplete: "postal-code" })}
            {field("city", "Città *", { autoComplete: "address-level2" })}
            {field("province", "Provincia", { maxLength: 40 })}
          </div>
          {field("country", "Paese (codice, es. IT) *", { maxLength: 2 })}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Annulla
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />} Continua al pagamento
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
