import { useEffect, useRef } from "react";
import { useAdsVisible } from "@/hooks/useAdsVisible";

type AdSlotProps = {
  /** Google AdSense publisher id, es. "ca-pub-XXXXXXXXXXXXXXXX" */
  client?: string;
  /** Slot id dell'unità annuncio */
  slot?: string;
  className?: string;
  label?: string;
};

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function AdSlot({ client, slot, className, label = "Spazio pubblicitario" }: AdSlotProps) {
  const pushed = useRef(false);
  const { resolved } = useAdsVisible();
  // Advertising has no consent purpose yet, so no ad unit may load.
  const visible = false;

  useEffect(() => {
    if (!visible || !client || !slot || pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* adsense non disponibile */
    }
  }, [visible, client, slot]);

  if (!resolved || !visible) return null;


  return (
    <aside
      aria-label={label}
      className={`w-full overflow-hidden rounded-xl border border-dashed border-border bg-surface-raised/60 ${className ?? ""}`}
    >
      <p className="flex flex-wrap items-center gap-x-2 border-b border-border/60 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
        <span>{label}</span>
        <span className="normal-case tracking-normal text-gold">
          (scompare con i piani PRO e TOP)
        </span>
      </p>
      {client && slot ? (
        <ins
          className="adsbygoogle block"
          style={{ display: "block" }}
          data-ad-client={client}
          data-ad-slot={slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      ) : (
        <div className="flex min-h-[90px] items-center justify-center px-4 py-6 text-center font-mono text-xs text-muted-foreground">
          Google Ads · 728×90 / responsive
        </div>
      )}
    </aside>
  );
}
