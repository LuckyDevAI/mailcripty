import { useEffect, useReducer, useRef, useState } from "react";
import { Globe, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { verifyDataRegionPassword } from "@/lib/data-region-password";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { dataRegionText } from "@/lib/i18n-sections";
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

export function DataRegionSettingsSection({ userId }: { userId: string | null }) {
  const { lang } = useI18n();
  const copy = dataRegionText(lang);
  const [state, dispatch] = useReducer(dataRegionReducer, { region: "eu", open: false, checked: false, verified: false });
  const [password, setPassword] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const attempt = useRef(0);
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    return () => { attempt.current += 1; };
  }, [userId]);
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
    attempt.current += 1;
    setPassword("");
    setPasswordError("");
    setVerifying(false);
    if (region === "eu" && !persist("eu")) return;
    dispatch({ type: "choose", region });
  };
  const confirm = () => {
    if (!state.open || !state.verified || !state.checked || !persist("global")) return;
    dispatch({ type: "confirm" });
  };
  const cancel = () => {
    attempt.current += 1;
    setPassword("");
    setPasswordError("");
    setVerifying(false);
    dispatch({ type: "cancel" });
  };
  const verify = async () => {
    if (!userId || !password || verifying || !state.open || state.verified) return;
    const currentAttempt = ++attempt.current;
    setVerifying(true);
    setPasswordError("");
    try {
      const { data, error } = await supabase.from("profiles")
        .select("encrypted_private_key").eq("id", userId).maybeSingle();
      if (error) throw error;
      if (!data?.encrypted_private_key) {
        if (currentAttempt === attempt.current) setPasswordError(copy.needKeys);
        return;
      }
      await verifyDataRegionPassword(data.encrypted_private_key, password);
      if (currentAttempt === attempt.current) dispatch({ type: "verified" });
    } catch {
      if (currentAttempt === attempt.current) setPasswordError(copy.verifyFailed);
    } finally {
      if (currentAttempt === attempt.current) {
        setPassword("");
        setVerifying(false);
      }
    }
  };
  const options = [
    {
      id: "eu" as const,
      icon: <EuFlag />,
      title: copy.euTitle,
      desc: copy.euDesc,
    },
    {
      id: "global" as const,
      icon: <Globe className="size-5 shrink-0" />,
      title: "Global / International",
      desc: copy.globalDesc,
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
        {copy.note}
      </p>
      {storageError && <p role="alert" className="text-xs text-destructive">{copy.storageError}</p>}
      <Dialog open={state.open} onOpenChange={(open) => { if (!open) cancel(); }}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
          <DialogHeader className="text-left">
            <ShieldAlert className="mb-2 size-6 text-destructive" aria-hidden="true" />
            <DialogTitle className="pr-6 leading-snug tracking-normal">{state.verified
              ? copy.confirmTitle
              : copy.verifyTitle}</DialogTitle>
            <DialogDescription className="leading-relaxed">
              {!state.verified ? copy.verifyDesc : copy.confirmDesc}
            </DialogDescription>
          </DialogHeader>
          {!state.verified ? (
            <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void verify(); }}>
              <div className="space-y-2">
                <Label htmlFor="datacenter-master-password">Master Password</Label>
                <Input id="datacenter-master-password" type="password" autoComplete="off" value={password}
                  disabled={verifying} onChange={(event) => setPassword(event.target.value)} />
              </div>
              {passwordError && <p role="alert" className="text-sm text-destructive">{passwordError}</p>}
              <DialogFooter className="gap-2">
                <Button type="button" variant="outline" onClick={cancel}>{copy.cancel}</Button>
                <Button type="submit" disabled={!password || !userId || verifying}>
                  {verifying ? copy.verifying : copy.verify}
                </Button>
              </DialogFooter>
            </form>
          ) : <>
          <p className="text-xs leading-relaxed text-muted-foreground">{copy.okNote}</p>
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed" htmlFor="global-datacenter-consent">
            <Checkbox id="global-datacenter-consent" className="mt-1" checked={state.checked} onCheckedChange={(checked) => dispatch({ type: "check", checked: checked === true })} />
            <span>{copy.consent}</span>
          </label>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={cancel}>{copy.cancel}</Button>
            <Button disabled={!state.checked} onClick={confirm}>OK</Button>
          </DialogFooter>
          </>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
