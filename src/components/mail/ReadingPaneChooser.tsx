import type { ReadingPane } from "@/hooks/useMailSettings";

const OPTIONS: { value: ReadingPane; label: string }[] = [
  { value: "right", label: "A destra" },
  { value: "bottom", label: "In basso" },
  { value: "expanded", label: "Espandi sempre" },
];

/** Miniatura schematica della disposizione elenco/lettura. */
function Thumb({ variant }: { variant: ReadingPane }) {
  const bar = <span className="block h-1.5 w-full rounded-sm bg-primary" />;
  const line = <span className="block h-1 w-full rounded-sm bg-muted-foreground/40" />;

  if (variant === "right") {
    return (
      <div className="flex h-16 w-full gap-1 rounded-md bg-muted/60 p-1">
        <div className="flex w-1/3 flex-col gap-1 rounded-sm bg-background p-1">
          {bar}
          {line}
          {line}
          {line}
        </div>
        <div className="flex flex-1 flex-col gap-1 rounded-sm bg-background p-1">
          {bar}
          <span className="block flex-1 rounded-sm bg-muted-foreground/15" />
        </div>
      </div>
    );
  }

  if (variant === "bottom") {
    return (
      <div className="flex h-16 w-full flex-col gap-1 rounded-md bg-muted/60 p-1">
        <div className="flex flex-col gap-1 rounded-sm bg-background p-1">
          {bar}
          {line}
        </div>
        <div className="flex flex-1 flex-col gap-1 rounded-sm bg-background p-1">
          {bar}
          <span className="block flex-1 rounded-sm bg-muted-foreground/15" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-16 w-full flex-col gap-1 rounded-md bg-muted/60 p-1">
      <div className="flex flex-1 flex-col gap-1 rounded-sm bg-background p-1">
        {bar}
        <span className="block flex-1 rounded-sm bg-muted-foreground/15" />
      </div>
    </div>
  );
}

/** Selettore "Riquadro di lettura" con le tre disposizioni. */
export function ReadingPaneChooser({
  value,
  onChange,
  compact = false,
}: {
  value: ReadingPane;
  onChange: (next: ReadingPane) => void;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <label
        aria-label="Riquadro di lettura"
        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2 py-1"
      >
        <span className="text-[11px] font-medium text-muted-foreground">Riquadro</span>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as ReadingPane)}
          className="cursor-pointer rounded-md bg-transparent py-0.5 text-[11px] font-medium text-foreground outline-none"
        >
          {OPTIONS.map((o) => (
            <option key={o.value} value={o.value} className="bg-popover text-popover-foreground">
              {o.label}
            </option>
          ))}
        </select>
      </label>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={`rounded-xl border p-2 text-center transition-colors ${
            value === o.value
              ? "border-primary bg-primary/5"
              : "border-border hover:border-muted-foreground/40"
          }`}
        >
          <Thumb variant={o.value} />
          <span
            className={`mt-2 block text-xs ${
              value === o.value ? "font-semibold text-foreground" : "text-muted-foreground"
            }`}
          >
            {o.label}
          </span>
        </button>
      ))}
    </div>
  );
}
