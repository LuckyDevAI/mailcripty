import { useEffect, useState } from "react";
import { fingerprint } from "@/lib/crypto";

/** Impronta SHA-256 della chiave pubblica; `null` finché non è calcolata o se non è valida. */
export function useKeyFingerprint(publicKeyJwk: string | null | undefined): string | null {
  const [value, setValue] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    setValue(null);
    if (!publicKeyJwk) return;
    fingerprint(publicKeyJwk)
      .then((fp) => {
        if (active) setValue(fp);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [publicKeyJwk]);
  return value;
}
