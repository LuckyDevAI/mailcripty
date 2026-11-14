import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguagePicker } from "@/components/layout/LanguagePicker";
import { EditionChooser } from "@/components/settings/EditionChooser";
import { Logo } from "@/components/brand/Logo";
import { useSiteEdition } from "@/lib/site-edition-context";
import { useI18n } from "@/lib/i18n";
import { startupText } from "@/lib/i18n-startup";
import type { SiteEdition } from "@/lib/site-edition";

export function StartupWelcome({ onDismiss }: { onDismiss: () => void }) {
  const { ready, needsChoice, setEdition } = useSiteEdition();
  const { lang } = useI18n();
  const [choice, setChoice] = useState<SiteEdition | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const visible = ready && needsChoice && !dismissed;
  useEffect(() => { if (visible) panel.current?.focus(); }, [visible]);
  if (!visible) return null;
  return <section ref={panel} tabIndex={-1} role="dialog" aria-modal="false" aria-labelledby="startup-title" className="fixed inset-x-3 top-4 z-[60] mx-auto max-h-[calc(100dvh-2rem)] max-w-2xl overflow-y-auto rounded-lg border border-border bg-background p-5 text-foreground shadow-panel sm:inset-x-6 sm:top-8 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Logo size={32} withWordmark />
      <div className="flex items-center gap-2"><LanguagePicker /><Button variant="ghost" size="icon" aria-label={startupText(lang, "close")} onClick={() => { setDismissed(true); onDismiss(); }}><X /></Button></div>
    </div>
    <h2 id="startup-title" className="mt-5 text-xl font-semibold">{startupText(lang, "welcome")}</h2>
    <p className="mb-4 mt-1 text-sm text-muted-foreground">{startupText(lang, "choose")}</p>
    <EditionChooser value={choice} onChange={setChoice} />
    <div className="mt-5 border-t border-border pt-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="size-4 text-primary" />{startupText(lang, "noticeTitle")}</h3>
      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{startupText(lang, "notice")}</p>
      <p className="mt-2 text-xs text-muted-foreground">{startupText(lang, "counts")} {startupText(lang, "clicks")}</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Link to="/privacy" className="text-xs underline" onClick={() => { setDismissed(true); onDismiss(); }}>{startupText(lang, "privacy")}</Link>
        <Button variant="gold" disabled={!choice} onClick={() => { if (choice) setEdition(choice); }}>{startupText(lang, "continue")}<ArrowRight /></Button>
      </div>
    </div>
  </section>;
}