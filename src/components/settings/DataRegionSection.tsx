import { useEffect, useReducer, useState } from "react";
import { Globe, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { DATA_REGION_KEY, DATA_REGION_CONSENT_KEY, dataRegionReducer, getDataRegion, type DataRegion } from "@/lib/data-region";

export { getDataRegion, type DataRegion } from "@/lib/data-region";

function EuFlag() {
  const stars = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return { x: 15 + Math.cos(a) * 6, y: 10 + Math.sin(a) * 6 };
  });
  return (
    <svg viewBox="0 0 30 20" className="h-5 w-7 shrink-0 rounded-sm" aria-label="European Union flag">
      <rect width="30" height="20" fill="#003399" />
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r="0.9" fill="#FFCC00" />
      ))}
    </svg>
  );
}

export function DataRegionSettingsSection() {
  const { lang } = useI18n();
  const it = lang === "it";
  const [state, dispatch] = useReducer(dataRegionReducer, { region: "eu", open: false, checked: false });
  const [storageError, setStorageError] = useState(false);
  useEffect(() => dispatch({ type: "hydrate", region: getDataRegion() }), []);
  const persist = (region: DataRegion) => {
    try {
      if (region === "global") localStorage.setItem(DATA_REGION_CONSENT_KEY, "confirmed");
      else localStorage.removeItem(DATA_REGION_CONSENT_KEY);
      localStorage.setItem(DATA_REGION_KEY, region);
      setStorageError(false);
      return true;
    } catch {
      setStorageError(true);
      return false;
    }
  };
  const choose = (region: DataRegion) => {
    if (region === "eu" && !persist("eu")) return;
    dispatch({ type: "choose", region });
  };
  const confirm = () => {
    if (!state.open || !state.checked || !persist("global")) return;
    dispatch({ type: "confirm" });
  };
  const options = [
    {
      id: "eu" as const,
      icon: <EuFlag />,
      title: it ? "Unione Europea (consigliata)" : "European Union (Recommended)",
      desc: it ? "Preferenza predefinita: datacenter nell'Unione Europea." : "Default preference: datacenters in the European Union.",
    },
    {
      id: "global" as const,
      icon: <Globe className="size-5 shrink-0" />,
      title: "Global / International",
      desc: it ? "Preferenza extra-UE, solo dopo conferma esplicita." : "Non-EU preference, only after explicit confirmation.",
    },
  ];
  return (
    <div className="space-y-2">
      {options.map((o) => (
        <Button
          key={o.id}
          type="button"
          variant="outline"
          aria-pressed={state.region === o.id}
          onClick={() => choose(o.id)}
          className={`flex h-auto w-full items-start justify-start gap-3 whitespace-normal px-3 py-3 text-left ${
            state.region === o.id ? "border-primary bg-primary/10" : "border-border"
          }`}
        >
          {o.icon}
          <span className="min-w-0">
            <span className="block text-sm font-semibold">{o.title}</span>
            <span className="block text-xs text-muted-foreground">{o.desc}</span>
          </span>
        </Button>
      ))}
      <p className="text-xs text-muted-foreground">
        {it
          ? "Questa scelta salva una preferenza su questo dispositivo: non trasferisce i dati né cambia i server attuali."
          : "This choice saves a preference on this device: it does not transfer data or change the current servers."}
      </p>
      {storageError && <p role="alert" className="text-xs text-destructive">{it ? "Impossibile salvare la preferenza. Consenti l'archiviazione nel browser e riprova." : "Could not save the preference. Allow browser storage and try again."}</p>}
      <Dialog open={state.open} onOpenChange={(open) => { if (!open) dispatch({ type: "cancel" }); }}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
          <DialogHeader className="text-left">
            <ShieldAlert className="mb-2 size-6 text-destructive" aria-hidden="true" />
            <DialogTitle className="pr-6 leading-snug tracking-normal">{it ? "Sei sicuro di voler cambiare datacenter?" : "Are you sure you want to change datacenter?"}</DialogTitle>
            <DialogDescription className="leading-relaxed">
              {it
                ? "La preferenza Global riguarda datacenter anche fuori dall'Unione Europea: in caso di trasferimento effettivo, non sarebbe più garantita la localizzazione esclusiva nell'area europea, né tutele locali equivalenti. Il GDPR non cessa automaticamente di applicarsi: eventuali trasferimenti richiedono le garanzie previste dalla normativa."
                : "The Global preference includes datacenters outside the European Union: an actual transfer would no longer guarantee EU-only data residency or equivalent local protections. GDPR does not automatically stop applying: any transfer requires the safeguards prescribed by law."}
            </DialogDescription>
          </DialogHeader>
          <p className="text-xs leading-relaxed text-muted-foreground">{it ? "Con OK salvi solo la preferenza; nessun trasferimento di dati viene avviato." : "OK only saves your preference; no data transfer is initiated."}</p>
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed" htmlFor="global-datacenter-consent">
            <Checkbox id="global-datacenter-consent" className="mt-1" checked={state.checked} onCheckedChange={(checked) => dispatch({ type: "check", checked: checked === true })} />
            <span>{it ? "Sì, cambia server location" : "Yes, change server location"}</span>
          </label>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => dispatch({ type: "cancel" })}>{it ? "Annulla" : "Cancel"}</Button>
            <Button disabled={!state.checked} onClick={confirm}>OK</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
