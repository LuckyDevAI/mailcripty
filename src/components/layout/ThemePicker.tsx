import { useEffect, useRef, useState } from "react";
import { Moon, Palette, Sun } from "lucide-react";
import { THEMES, useTheme } from "@/lib/theme";
import { useI18n } from "@/lib/i18n";

export function ThemePicker({ className = "", placement = "top" }: { className?: string; placement?: "top" | "bottom" }) {
  const { theme, setTheme, toggleMode, mode } = useTheme();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  return (
    <div ref={ref} className={`relative inline-flex items-center gap-1 ${className}`}>
      <button
        type="button"
        onClick={toggleMode}
        aria-label={mode === "dark" ? "Light" : "Dark"}
        className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-surface-raised text-foreground transition-colors hover:bg-accent"
      >
        {mode === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
      </button>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-raised px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
      >
        <Palette className="size-4" /> {t("theme.title")}
      </button>

      {open ? (
        <div className={`absolute right-0 z-50 w-72 ${placement === "top" ? "bottom-full mb-2" : "top-full mt-2"} overflow-hidden rounded-xl border border-border bg-popover shadow-xl`}>
          <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
            <span className="text-sm font-semibold text-primary">{t("theme.title")}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              {t("theme.close")}
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto py-1">
            {THEMES.map((th) => (
              <button
                key={th.id}
                type="button"
                onClick={() => {
                  setTheme(th.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-accent ${
                  theme === th.id ? "bg-accent font-semibold text-primary" : "text-foreground"
                }`}
              >
                <span
                  className="size-4 shrink-0 rounded-full border border-border"
                  style={{ background: th.dot }}
                />
                <span className="flex-1">{th.name}</span>
                <span aria-hidden style={th.emojiFilter ? { filter: th.emojiFilter } : undefined}>
                  {th.emoji}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
