import { useEffect, useRef } from "react";
import { TURNSTILE_ENABLED, renderTurnstile } from "@/lib/turnstile";

/**
 * Widget Cloudflare Turnstile. Se la chiave pubblica non è configurata
 * non renderizza nulla e il token resta vuoto (verifica saltata sul server).
 */
export function TurnstileWidget({
  onToken,
  onWidget,
}: {
  onToken: (token: string) => void;
  onWidget?: (id: string | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!TURNSTILE_ENABLED || !ref.current) return;
    let cancelled = false;
    void renderTurnstile(ref.current, onToken).then((id) => {
      if (!cancelled) onWidget?.(id);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!TURNSTILE_ENABLED) return null;
  return <div ref={ref} className="min-h-[65px]" />;
}
