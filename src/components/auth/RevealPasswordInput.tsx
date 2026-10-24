import { forwardRef, useEffect, useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Durata (ms) per cui la password resta visibile dopo aver premuto l'occhietto. */
export const REVEAL_MS = 5000;

/** Stato "mostra password" che si richiude da solo dopo 5 secondi. */
export function useTimedReveal(ms = REVEAL_MS) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!show) return;
    const id = window.setTimeout(() => setShow(false), ms);
    return () => window.clearTimeout(id);
  }, [show, ms]);
  return [show, setShow] as const;
}

type Props = Omit<ComponentProps<typeof Input>, "type">;

export const RevealPasswordInput = forwardRef<HTMLInputElement, Props>(
  ({ className, ...props }, ref) => {
    const [show, setShow] = useTimedReveal();
    return (
      <div className="relative">
        <Input ref={ref} {...props} type={show ? "text" : "password"} className={cn("pr-10", className)} />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
          aria-label={show ? "Nascondi password" : "Mostra password per 5 secondi"}
          title={show ? "Nascondi password" : "Mostra password per 5 secondi"}
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    );
  },
);
RevealPasswordInput.displayName = "RevealPasswordInput";
