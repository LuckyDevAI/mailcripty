import { Check, RotateCcw } from "lucide-react";
import { FONT_COLORS, useFontColor } from "@/lib/font-color";

/** Palette del colore dei caratteri, indipendente dal tema. */
export function FontColorPalette({ className = "" }: { className?: string }) {
  const { color, setColor } = useFontColor();
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <span className="text-xs text-muted-foreground">Colore:</span>
      {FONT_COLORS.map((c) => (
        <button
          key={c.id}
          type="button"
          title={c.name}
          aria-label={c.name}
          onClick={() => setColor(c.id)}
          className={`flex size-7 items-center justify-center rounded-full border-2 transition-transform hover:scale-110 ${
            color === c.id ? "border-primary" : "border-border"
          }`}
          style={{ backgroundColor: c.hex }}
        >
          {color === c.id ? (
            <Check className="size-3.5" style={{ color: c.id === "white" || c.id === "gold" ? "#0A0A0A" : "#FFFFFF" }} />
          ) : null}
        </button>
      ))}
      <button
        type="button"
        title="Colore del tema"
        onClick={() => setColor(null)}
        className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] transition-colors hover:bg-accent ${
          color === null ? "border-primary" : "border-border"
        }`}
      >
        <RotateCcw className="size-3" /> Tema
      </button>
    </div>
  );
}
