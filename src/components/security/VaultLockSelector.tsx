import { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { VAULT_LOCK_OPTIONS, getVaultLockHours, setVaultLockHours } from "@/lib/vaultSession";

export function VaultLockSelector() {
  const [hours, setHours] = useState(3);
  useEffect(() => setHours(getVaultLockHours()), []);

  return (
    <div className="flex flex-nowrap items-center gap-3 overflow-x-auto rounded-lg border border-border p-4">
      <span className="flex shrink-0 items-center gap-2 text-sm font-medium">
        <Lock className="size-4 text-primary" /> Blocca account ogni:
      </span>
      <div role="radiogroup" className="flex shrink-0 gap-1 rounded-full bg-muted p-1">
        {VAULT_LOCK_OPTIONS.map((h) => (
          <button
            key={h}
            type="button"
            role="radio"
            aria-checked={hours === h}
            onClick={() => {
              setVaultLockHours(h);
              setHours(h);
            }}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm transition-colors ${
              hours === h
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {h === 1 ? "1 ora" : `${h} ore`}
          </button>
        ))}
      </div>
    </div>
  );
}
