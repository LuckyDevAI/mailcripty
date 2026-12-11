import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import type { Database } from "@/integrations/supabase/types";
import { EMPTY, billingFromRow, billingSchema, type BillingData } from "./billing-data";
export type { BillingData } from "./billing-data";

export function BillingDetailsDialog({
  open,
  onOpenChange,
  userId,
  planName,
  onConfirmed,
  embedded = false,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  userId: string;
  planName?: string;
  embedded?: boolean;
  onConfirmed: (data: BillingData) => void;
}) {
  const [data, setData] = useState<BillingData>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const queryClient = useQueryClient();
  const queryKey = ["billing-profile", userId];
  const profile = useQuery({
    queryKey,
    enabled: open && !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("billing_profiles").select("*").eq("user_id", userId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const save = useMutation({
    mutationFn: async (row: Database["public"]["Tables"]["billing_profiles"]["Insert"]) => {
      const { error } = await supabase.from("billing_profiles").upsert(row);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
  const saving = save.isPending;

  useEffect(() => {
    if (!open || !profile.isSuccess) return;
    setData(billingFromRow(profile.data));
    setErrors({});
  }, [open, profile.data, profile.isSuccess]);

  const set = (k: keyof BillingData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setData((d) => ({ ...d, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = billingSchema.safeParse(data);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => (errs[String(i.path[0])] ??= i.message));
      setErrors(errs);
      return;
    }
    setErrors({});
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
    try {
      await save.mutateAsync(row);
      if (embedded) toast.success("Dati fiscali salvati");
      else onOpenChange(false);
      onConfirmed({ ...d, country: row.country });
    } catch {
      toast.error("Impossibile salvare i dati di fatturazione. Riprova.");
    }
  };

  const field = (k: keyof BillingData, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="space-y-1">
      <Label htmlFor={`bill-${k}`}>{label}</Label>
      <Input id={`bill-${k}`} value={data[k]} disabled={saving} onChange={set(k)} {...props} />
      {errors[k] && <p className="text-xs text-destructive">{errors[k]}</p>}
    </div>
  );

  const az = data.customer_type === "azienda";

  const form = profile.isPending ? (
    <p role="status" className="py-4 text-sm">Caricamento dati fiscali…</p>
  ) : profile.isError ? (
    <div className="space-y-2"><p role="alert">Impossibile caricare i dati fiscali.</p><Button onClick={() => void profile.refetch()}>Riprova</Button></div>
  ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(["privato", "azienda"] as const).map((t) => (
              <Button
                key={t}
                type="button"
                disabled={saving}
                className="h-auto min-h-10 whitespace-normal"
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
            {field("tax_code", data.country.toUpperCase() === "IT" ? "Codice fiscale *" : "Codice fiscale")}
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
            {field("province", az ? "Provincia / Regione *" : "Provincia", { maxLength: 40 })}
          </div>
          {field("country", "Paese (codice, es. IT) *", { maxLength: 2 })}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" disabled={saving} variant="ghost" onClick={() => { if (embedded) { setData(billingFromRow(profile.data)); setErrors({}); } else onOpenChange(false); }}>
              {embedded ? "Ripristina dati salvati" : "Annulla"}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />} {embedded ? "Salva dati fiscali" : "Continua al pagamento"}
            </Button>
          </div>
        </form>
  );
  if (embedded) return <div className="mt-4 space-y-4">
    <p className="text-sm text-muted-foreground">Inserisci i dati ufficiali del professionista o della società, anche durante la prova gratuita. Puoi aggiornarli prima del prossimo acquisto. Le modifiche non cambiano le fatture già emesse.</p>
    <p className="text-xs text-muted-foreground">Il salvataggio non certifica la validità fiscale della Partita IVA e non invia fatture tramite SDI.</p>
    {form}
  </div>;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Dati per fattura / ricevuta</DialogTitle>
          <DialogDescription>
            Piano {planName}: inserisci i tuoi dati fiscali e l'indirizzo. Li useremo per emettere il documento.
          </DialogDescription>
        </DialogHeader>
        {form}
      </DialogContent>
    </Dialog>
  );
}
