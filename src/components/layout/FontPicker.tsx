import { useEffect, useRef, useState } from "react";
import { Check, Type } from "lucide-react";
import { FONTS, useFont } from "@/lib/font";
import { FontColorPalette } from "./FontColorPalette";

const SAMPLE = "Aa Bb Cc 0123 — Posta cifrata";

/** Selettore compatto del carattere dell'interfaccia (menu a tendina con anteprima). */
export function FontPicker({
  className = "",
  placement = "top",
}: {
  className?: string;
  placement?: "top" | "bottom";
}) {
  const { font, setFont } = useFont();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = FONTS.find((f) => f.id === font);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  return (
    <div ref={ref} className={`relative inline-flex items-center ${className}`}>
      <button
        type="button"
        data-tip="SCEGLI IL CARATTERE"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-raised px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
      >
        <Type className="size-4" /> Carattere
      </button>

      {open ? (
        <div
          className={`absolute right-0 z-50 w-80 ${placement === "top" ? "bottom-full mb-2" : "top-full mt-2"} overflow-hidden rounded-xl border border-border bg-popover shadow-xl`}
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
            <span className="text-sm font-semibold text-primary">Carattere</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              Chiudi
            </button>
          </div>
          <FontColorPalette className="border-b border-border px-4 py-2.5" />
          <div className="max-h-96 overflow-y-auto py-1">
            {FONTS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setFont(f.id);
                  setOpen(false);
                }}
                className={`flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors hover:bg-accent ${
                  current?.id === f.id ? "bg-accent" : ""
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span
                    className="block truncate text-sm font-semibold"
                    style={{ fontFamily: f.stack }}
                  >
                    {f.name}
                  </span>
                  <span className="block text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    {f.style}
                  </span>
                  <span
                    className="mt-0.5 block truncate text-sm text-foreground/80"
                    style={{ fontFamily: f.stack }}
                  >
                    {SAMPLE}
                  </span>
                </span>
                {current?.id === f.id ? (
                  <Check className="mt-1 size-4 shrink-0 text-primary" />
                ) : null}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Pannello esteso: griglia di 10 caratteri con anteprima, per /dashboard. */
export function FontSettingsSection() {
  const { font, setFont } = useFont();

  return (
    <section className="space-y-3">
      <div>
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Type className="size-4 text-primary" /> Carattere dell'interfaccia
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Scegli tra 10 caratteri: la scelta vale subito in tutta l'app.
        </p>
      </div>
      <FontColorPalette />
      <ul className="grid gap-2 sm:grid-cols-2">
        {FONTS.map((f) => (
          <li key={f.id}>
            <button
              type="button"
              onClick={() => setFont(f.id)}
              className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors hover:bg-accent ${
                font === f.id ? "border-primary bg-accent" : "border-border"
              }`}
            >
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span
                    className="truncate text-sm font-semibold"
                    style={{ fontFamily: f.stack }}
                  >
                    {f.name}
                  </span>
                  <span className="shrink-0 rounded-full border border-border px-1.5 py-0.5 text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                    {f.style}
                  </span>
                </span>
                <span
                  className="mt-0.5 block truncate text-sm text-foreground/80"
                  style={{ fontFamily: f.stack }}
                >
                  {SAMPLE}
                </span>
              </span>
              {font === f.id ? <Check className="size-4 shrink-0 text-primary" /> : null}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
