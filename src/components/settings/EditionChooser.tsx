import { Globe2, Flag } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useI18n } from "@/lib/i18n";
import { startupText } from "@/lib/i18n-startup";
import { parseEditionPreference } from "@/lib/startup-preferences";
import { useSiteEdition } from "@/lib/site-edition-context";
import type { SiteEdition } from "@/lib/site-edition";

export function EditionChooser({ value, onChange }: { value: SiteEdition | null; onChange: (edition: SiteEdition) => void }) {
  const { lang } = useI18n();
  return <div className="space-y-3">
    <RadioGroup value={value ?? ""} onValueChange={(next) => { const edition = parseEditionPreference(next); if (edition) onChange(edition); }} aria-label={startupText(lang, "choose")} className="grid gap-3 sm:grid-cols-2">
      {(["european", "international"] as const).map((edition) => {
        const Icon = edition === "european" ? Flag : Globe2;
        return <Label key={edition} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${value === edition ? "border-primary bg-accent" : "border-border bg-surface"}`}>
          <RadioGroupItem value={edition} aria-label={edition === "european" ? "MailCripty .eu" : "MailCripty .com"} className="mt-1 shrink-0" />
          <span className="min-w-0 space-y-2">
            <span className="flex items-center gap-2 text-base font-semibold"><Icon className="size-4 shrink-0 text-primary" />MailCripty {edition === "european" ? ".eu" : ".com"}</span>
            <span className="block text-sm font-normal leading-relaxed text-muted-foreground">{startupText(lang, edition === "european" ? "eu" : "com")}</span>
          </span>
        </Label>;
      })}
    </RadioGroup>
    <Link to="/privacy" className="inline-block text-xs text-primary underline">{startupText(lang, "privacy")}</Link>
    <p className="text-xs leading-relaxed text-muted-foreground">{startupText(lang, "shared")}</p>
  </div>;
}

export function EditionSettingsSection() {
  const { edition, setEdition } = useSiteEdition();
  const { lang } = useI18n();
  return <div className="space-y-3"><EditionChooser value={edition} onChange={setEdition} /><p className="text-xs text-muted-foreground" role="status">{startupText(lang, "saved")}</p></div>;
}