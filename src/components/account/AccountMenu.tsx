import { useEffect, useRef, useState } from "react";
import { ChevronDown, LockKeyhole, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DeleteAccountButton } from "@/components/account/DeleteAccountButton";

/** Menu a tendina dell'account: resta montato per non chiudere la conferma di eliminazione. */
export function AccountMenu({ onSignOut, onLock }: { onSignOut: () => void; onLock: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <Button variant="secondary" size="sm" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="gap-1">
        <LockKeyhole className="size-4" /> Account
        <ChevronDown className={`size-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </Button>
      <div
        role="menu"
        className={`absolute right-0 top-full z-50 mt-2 w-64 flex-col gap-2 rounded-md border border-border bg-popover p-3 text-popover-foreground shadow-lg ${open ? "flex" : "hidden"}`}
      >
        <p className="rounded-md border border-primary/40 bg-primary/10 px-2 py-1.5 text-xs font-medium">
          ⏱ Promemoria: ogni 3 ore, per sicurezza, la cassetta si blocca e devi reinserire la Master Password.
        </p>
        <Button variant="success" size="sm" onClick={() => { setOpen(false); onLock(); }} className="justify-start gap-2">
          <LockKeyhole className="size-4" /> Blocca account
        </Button>
        <Button variant="exit" size="sm" onClick={() => { setOpen(false); onSignOut(); }} className="justify-start gap-2">
          <LogOut className="size-4" /> Esci account
        </Button>
        <DeleteAccountButton className="w-full justify-start gap-2" />
      </div>
    </div>
  );
}
