import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { THEMES, useTheme } from "@/lib/theme";
import { getTipsEnabled, setTipsEnabled } from "@/components/layout/MouseTips";
import { Switch } from "@/components/ui/switch";

export function ThemeSettingsSection() {
  const { theme, setTheme, mode, toggleMode } = useTheme();
  return (
    <div className="space-y-3">
      <Button type="button" variant="outline" size="sm" onClick={toggleMode}>
        {mode === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
        {mode === "dark" ? "Passa a chiaro" : "Passa a scuro"}
      </Button>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {THEMES.map((th) => (
          <Button
            key={th.id}
            type="button"
            variant="outline"
            onClick={() => setTheme(th.id)}
            aria-pressed={theme === th.id}
            className={`flex h-auto min-w-0 items-center justify-start gap-2 px-3 py-2 text-left text-sm ${
              theme === th.id ? "border-primary bg-primary/10 font-semibold" : "border-border"
            }`}
          >
            <span className="size-4 shrink-0 rounded-full border border-border" style={{ background: th.dot }} />
            <span className="flex-1 truncate">{th.name}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}

export function MouseTipsSettingsSection() {
  const [on, setOn] = useState(true);
  useEffect(() => setOn(getTipsEnabled()), []);
  return (
    <div className="flex items-center justify-between gap-4">
      <p className="text-xs text-muted-foreground">
        Mostra una spiegazione in MAIUSCOLO sopra ogni pulsante e funzione, al passaggio del mouse.
      </p>
      <Switch
        checked={on}
        aria-label="Attiva o disattiva i Mouse Tips"
        onCheckedChange={(v) => {
          setOn(v);
          setTipsEnabled(v);
        }}
      />
    </div>
  );
}
