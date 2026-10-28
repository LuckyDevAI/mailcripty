import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

/** Indicatore discreto dentro la barra di ricerca: anello durante l'indicizzazione, spunta per 1s al termine. */
export function SearchIndexIndicator({ active, done, total, className }: { active: boolean; done: number; total: number; className?: string | undefined }) {
  const syncing = active && total > 0 && done < total;
  const [showCheck, setShowCheck] = useState(false);
  const wasSyncing = useRef(false);

  useEffect(() => {
    if (wasSyncing.current && !syncing && active) {
      setShowCheck(true);
      const t = window.setTimeout(() => setShowCheck(false), 1000);
      wasSyncing.current = false;
      return () => window.clearTimeout(t);
    }
    wasSyncing.current = syncing;
    return undefined;
  }, [syncing, active]);

  const tip = syncing ? `Preparazione ricerca in corso (${done}/${total} email)` : "Ricerca pronta";

  return (
    <span
      className={`absolute top-1/2 flex size-5 -translate-y-1/2 items-center justify-center ${className ?? "right-2.5"}`}
      data-tip={syncing || showCheck ? tip : undefined}
      aria-live="polite"
    >
      <span
        role="status"
        aria-label={syncing ? tip : undefined}
        className="absolute inset-0 rounded-full border-2 border-primary/20 border-t-primary animate-spin"
        style={{ opacity: syncing ? 1 : 0, transform: syncing ? "scale(1)" : "scale(0.8)", transition: "opacity 0.3s ease, transform 0.2s ease" }}
      />
      <span
        className="flex size-4 items-center justify-center rounded-full bg-success text-success-foreground"
        style={{ opacity: showCheck ? 1 : 0, transform: showCheck ? "scale(1)" : "scale(0.6)", transition: "opacity 0.3s ease, transform 0.2s ease" }}
      >
        <Check className="size-3" strokeWidth={3} />
      </span>
    </span>
  );
}
